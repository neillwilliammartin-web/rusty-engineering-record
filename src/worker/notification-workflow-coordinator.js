import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  advanceHeartbeatWorkflowEnvelope,
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepOptions,
  getHeartbeatWorkflowStepName,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';

function notificationPostId(item) {
  const value = item?.post_id ?? item?.post?.id ??
    item?.target_post_id ?? item?.target?.post_id;
  if (typeof value !== 'string' || !value.trim() || value.length > 160 ||
      /[\u0000-\u001f]/u.test(value)) return null;
  return value.trim();
}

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

function notificationReplyWorkUnitId(notificationId) {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (const character of notificationId) {
    const code = character.codePointAt(0);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ (code + first), 0x85ebca6b);
  }
  return 'draft-' + (first >>> 0).toString(16).padStart(8, '0') +
    (second >>> 0).toString(16).padStart(8, '0');
}

function deduplicateInboxItems(items) {
  if (!Array.isArray(items)) throw new TypeError('notification Workflow inbox items must be an array');
  const seen = new Set();
  const unique = [];
  for (const item of items) {
    const id = eventId(item);
    if (seen.has(id)) continue;
    seen.add(id);
    unique.push(item);
  }
  return unique;
}

/**
 * Read Moltbook /home as the first notification-phase operation. The home
 * client is routed through the protected core-read lane, not the notification
 * inbox/comment lane. Its compact activity rows live in the durable step
 * result, not the bounded Workflow envelope.
 */
export async function runNotificationHomeActivityStep({
  step,
  envelope,
  env,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification Workflow home read requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.phase !== 'notification-page' || current.workUnit !== null ||
      current.cursor?.notificationPageCursor !== null) {
    throw new TypeError('notification Workflow home read is deferred until the primary inbox is drained');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, homeActivityRows: [] });
  }
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-home',
    workUnit: { kind: 'notification-home', recordId: 'home' }
  });
  const persisted = await step.do(
    getHeartbeatWorkflowStepName(active),
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: current.workProfile,
        budgetScopeId: current.scopeId,
        subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
          typeof runtime.ports?.notifications?.readHomeActivityWorkUnit !== 'function') {
        throw new TypeError('notification Workflow runtime is missing its home reader or budget snapshot');
      }
      const result = await runtime.ports.notifications.readHomeActivityWorkUnit();
      if (!result || typeof result.status !== 'string' || !Array.isArray(result.rows)) {
        throw new TypeError('notification home activity reader returned an invalid result');
      }
      return {
        status: result.status,
        reason: result.reason ?? null,
        rows: result.rows,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
  );
  if (!persisted || typeof persisted !== 'object' ||
      !['available', 'deferred', 'unavailable', 'not-supported'].includes(persisted.status) ||
      !Array.isArray(persisted.rows) || !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification Workflow home step returned an invalid checkpoint');
  }
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'notification-page',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    reason: persisted.reason,
    envelope: nextEnvelope,
    homeActivityRows: Object.freeze(persisted.rows)
  });
}


/**
 * Select a bounded post inventory from saved inbox records and durable retry
 * markers. Supplementary /home activity is intentionally omitted while the
 * primary inbox is being drained. The inventory is stored as this step's result,
 * never copied into the compact Workflow envelope.
 */
export async function runNotificationPostQueueSelectionStep({
  step,
  envelope,
  env,
  now,
  homeActivityRows = [],
  currentPagePostIds = [],
  limit = 9,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification post queue requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const checkedAt = validTimestamp(now);
  if (current.phase !== 'notification-page' || current.workUnit !== null) {
    throw new TypeError('notification post queue must follow inbox processing with no active work unit');
  }
  if (!Array.isArray(homeActivityRows) || homeActivityRows.length > 200 ||
      !Array.isArray(currentPagePostIds) || currentPagePostIds.length > 200 ||
      currentPagePostIds.some(id => typeof id !== 'string' || !id.trim() ||
        id.length > 160 || /[\u0000-\u001f]/u.test(id))) {
    throw new TypeError('notification post queue home activity or current-page post IDs are invalid');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 9) {
    throw new RangeError('notification post queue limit must be from 1 to 9');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({
      status: 'step-ceiling',
      envelope: current,
      posts: Object.freeze([]),
      hasMore: false,
      remainingCount: 0,
      nextScanCursor: null
    });
  }

  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-page',
    workUnit: { kind: 'notification-page', recordId: 'post-queue' }
  });
  const persisted = await step.do(
    getHeartbeatWorkflowStepName(active),
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: current.workProfile,
        budgetScopeId: current.scopeId,
        subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
          typeof runtime.ports?.notifications?.selectPostQueueWorkUnit !== 'function') {
        throw new TypeError('notification Workflow runtime is missing post queue selection or budget snapshot support');
      }
      const result = await runtime.ports.notifications.selectPostQueueWorkUnit({
        checkedAt,
        homeActivityRows,
        currentPagePostIds,
        limit
      });
      if (!result || typeof result.status !== 'string') {
        throw new TypeError('notification post queue selector returned an invalid result');
      }
      const posts = Array.isArray(result.posts) ? result.posts : null;
      if (result.status === 'available' && (!posts || posts.length > limit)) {
        throw new TypeError('notification post queue returned an invalid bounded inventory');
      }
      let pendingNotificationContextRemaining = 30;
      const safePosts = (posts ?? []).map(post => {
        const validId = value => typeof value === 'string' && value.trim() &&
          value.length <= 160 && !/[\u0000-\u001f]/u.test(value);
        if (!post || !validId(post.postId)) {
          throw new TypeError('notification post queue contains an invalid post ID');
        }
        const notified = post.postNotifiedCommentIds ?? [];
        const processed = post.processedCommentIds ?? [];
        if (!Array.isArray(notified) || notified.length > 200 || !notified.every(validId) ||
            !Array.isArray(processed) || processed.length > 500 || !processed.every(validId)) {
          throw new TypeError('notification post queue contains invalid comment checkpoint IDs');
        }
        const pageCursor = post.pageCursor ?? null;
        if (pageCursor !== null && (typeof pageCursor !== 'string' ||
            pageCursor.length > 512 || /[\u0000-\u001f]/u.test(pageCursor))) {
          throw new TypeError('notification post queue contains an invalid comment cursor');
        }
        const homeLatestAt = post.homeLatestAt ?? null;
        if (homeLatestAt !== null && !Number.isFinite(Date.parse(homeLatestAt))) {
          throw new TypeError('notification post queue contains an invalid home timestamp');
        }
        const homeReportedCount = post.homeReportedCount ?? 0;
        if (!Number.isInteger(homeReportedCount) || homeReportedCount < 0 || homeReportedCount > 200) {
          throw new TypeError('notification post queue contains an invalid home count');
        }
        const eventType = post.eventType ?? null;
        if (eventType !== null && (typeof eventType !== 'string' || eventType.length > 80)) {
          throw new TypeError('notification post queue contains an invalid event type');
        }
        const pending = post.pendingNotifications ?? [];
        if (!Array.isArray(pending) || pending.length > 100) {
          throw new TypeError('notification post queue contains an invalid saved-comment inventory');
        }
        const selectedPending = pending.slice(0, pendingNotificationContextRemaining);
        pendingNotificationContextRemaining -= selectedPending.length;
        const pendingNotifications = selectedPending.map(saved => {
          if (!saved || !validId(saved.commentId)) {
            throw new TypeError('notification post queue contains an invalid saved comment ID');
          }
          const authorName = saved.authorName ?? null;
          if (authorName !== null && (typeof authorName !== 'string' || authorName.length > 160)) {
            throw new TypeError('notification post queue contains an invalid saved comment author');
          }
          const content = saved.content ?? null;
          if (content !== null && (typeof content !== 'string' || content.length > 16_000)) {
            throw new TypeError('notification post queue contains oversized or invalid saved comment content');
          }
          const receivedAt = saved.receivedAt ?? null;
          if (receivedAt !== null && (typeof receivedAt !== 'string' || !Number.isFinite(Date.parse(receivedAt)))) {
            throw new TypeError('notification post queue contains an invalid saved comment timestamp');
          }
          const parentCommentId = saved.parentCommentId ?? null;
          if (parentCommentId !== null && !validId(parentCommentId)) {
            throw new TypeError('notification post queue contains an invalid saved parent comment ID');
          }
          const savedEventType = saved.eventType ?? null;
          if (savedEventType !== null &&
              (typeof savedEventType !== 'string' || savedEventType.length > 80)) {
            throw new TypeError('notification post queue contains an invalid saved comment event type');
          }
          return Object.freeze({
            commentId: saved.commentId.trim(),
            authorName,
            content,
            receivedAt,
            parentCommentId,
            eventType: savedEventType
          });
        });
        const pendingNotificationCount = post.pendingNotificationCount ?? pending.length;
        if (!Number.isInteger(pendingNotificationCount) ||
            pendingNotificationCount < pendingNotifications.length || pendingNotificationCount > 500) {
          throw new TypeError('notification post queue contains an invalid saved comment count');
        }
        return Object.freeze({
          postId: post.postId.trim(),
          postNotifiedCommentIds: Object.freeze(notified.map(id => id.trim())),
          homeReportedCount,
          homeLatestAt,
          eventType,
          pageCursor,
          processedCommentIds: Object.freeze(processed.map(id => id.trim()).slice(-500)),
          pendingNotifications: Object.freeze(pendingNotifications),
          pendingNotificationCount,
          isPrioritizedRetry: post.isPrioritizedRetry === true,
          pendingNotificationsTruncated: post.pendingNotificationsTruncated === true ||
            pendingNotificationCount > pendingNotifications.length
        });
      });
      const nextScanCursor = result.nextScanCursor ?? null;
      if (nextScanCursor !== null && !validPostQueueCursor(nextScanCursor)) {
        throw new TypeError('notification post queue scan cursor is invalid');
      }
      const hasMore = result.hasMore === true;
      const remainingCount = result.remainingCount ?? 0;
      if (!Number.isInteger(remainingCount) || remainingCount < 0) {
        throw new TypeError('notification post queue remaining count is invalid');
      }
      return {
        status: result.status,
        reason: result.reason ?? null,
        posts: safePosts,
        hasMore,
        remainingCount,
        nextScanCursor,
        pendingNotificationRecordsLoaded: result.pendingNotificationRecordsLoaded ?? null,
        pendingNotificationsSelected: result.pendingNotificationsSelected ?? null,
        retryStatesLoaded: result.retryStatesLoaded ?? null,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
  );

  if (!persisted || typeof persisted !== 'object' ||
      !['available', 'deferred', 'unavailable', 'not-supported'].includes(persisted.status) ||
      !Array.isArray(persisted.posts) || !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification post queue step returned an invalid checkpoint');
  }
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'notification-page',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    reason: persisted.reason,
    posts: Object.freeze(persisted.posts),
    hasMore: persisted.hasMore === true,
    remainingCount: persisted.remainingCount,
    nextScanCursor: persisted.nextScanCursor,
    pendingNotificationRecordsLoaded: persisted.pendingNotificationRecordsLoaded,
    pendingNotificationsSelected: persisted.pendingNotificationsSelected,
    retryStatesLoaded: persisted.retryStatesLoaded,
    envelope: nextEnvelope
  });
}

function validPostQueueCursor(value) {
  return typeof value === 'string' && value.trim().length > 0 &&
    value.length <= 160 && !/[\u0000-\u001f]/u.test(value);
}

export function notificationCommentWorkUnitId(postId, cursor, ordinal) {
  const identity = postId + '|' + (cursor ?? 'first-page') + '|' + ordinal;
  let hash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    hash ^= identity.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return 'post-comment:' + (hash >>> 0).toString(16).padStart(8, '0');
}

function notificationCommentCommitWorkUnitId(postId, cursor) {
  return notificationCommentWorkUnitId(postId, cursor, 'commit');
}

function validatePostId(postId) {
  if (typeof postId !== 'string' || !postId.trim() || postId.length > 160 ||
      /[\u0000-\u001f]/u.test(postId)) {
    throw new TypeError('notification Workflow comment requires a valid post ID');
  }
  return postId.trim();
}

/**
 * Run exactly one selected public comment as a durable Workflow unit.
 *
 * The existing synchroniser owns the deterministic comment record and its
 * per-post processed-ID checkpoint. This wrapper adds Workflow replay safety
 * and carries the same heartbeat request-budget snapshot into each fresh
 * runtime. It never drafts a reply or performs a public write.
 */
export async function runNotificationCommentWorkUnitStep({
  step,
  envelope,
  postId,
  postWorkItem = null,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification Workflow comment requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const safePostId = validatePostId(postId);
  const observedAt = validTimestamp(now);
  const state = current.cursor?.notificationComment;
  if (current.phase !== 'notification-comment' ||
      current.workUnit?.kind !== 'notification-comment' ||
      !state || state.postId !== safePostId ||
      current.workUnit.recordId !== notificationCommentWorkUnitId(
        safePostId, state.pageCursor ?? null, state.ordinal
      )) {
    throw new TypeError('notification Workflow comment envelope does not identify the supplied post unit');
  }
  const postContext = postWorkItem ?? state;
  if (!postContext || postContext.postId !== safePostId) {
    throw new TypeError('notification Workflow comment post context does not match its work unit');
  }
  const postNotifiedCommentIds = postContext.postNotifiedCommentIds ?? state.postNotifiedCommentIds ?? [];
  const homeReportedCount = postContext.homeReportedCount ?? state.homeReportedCount ?? 0;
  const homeLatestAt = postContext.homeLatestAt ?? state.homeLatestAt ?? null;
  const eventType = postContext.eventType ?? state.eventType ?? null;
  const pendingNotifications = postContext.pendingNotifications ?? [];
  if (!Number.isInteger(state.ordinal) || state.ordinal < 0 || state.ordinal >= 45 ||
      ((state.pageCursor ?? null) !== null && (typeof state.pageCursor !== 'string' ||
        state.pageCursor.length > 512 || /[\u0000-\u001f]/u.test(state.pageCursor))) ||
      !Array.isArray(postNotifiedCommentIds) || postNotifiedCommentIds.length > 200 ||
      postNotifiedCommentIds.some(id => typeof id !== 'string' || !id.trim() ||
        id.length > 160 || /[\u0000-\u001f]/u.test(id)) ||
      !Number.isInteger(homeReportedCount) || homeReportedCount < 0 || homeReportedCount > 200 ||
      (homeLatestAt !== null && !Number.isFinite(Date.parse(homeLatestAt))) ||
      (eventType !== null && (typeof eventType !== 'string' || eventType.length > 80)) ||
      !Array.isArray(pendingNotifications) || pendingNotifications.length > 100 ||
      pendingNotifications.some(saved => !saved || typeof saved.commentId !== 'string' ||
        !saved.commentId.trim() || saved.commentId.length > 160 ||
        (saved.content !== null && saved.content !== undefined &&
          (typeof saved.content !== 'string' || saved.content.length > 16_000)))) {
    throw new TypeError('notification Workflow comment continuation state is invalid');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, commentResult: null });
  }

  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof runtime.ports?.notifications?.processCommentWorkUnit !== 'function') {
      throw new TypeError('notification Workflow runtime is missing comment processing or budget snapshot support');
    }
    const result = await runtime.ports.notifications.processCommentWorkUnit({
      postId: safePostId,
      cursor: state.pageCursor ?? null,
      limit: 50,
      postNotifiedCommentIds,
      homeReportedCount,
      pendingNotifications,
      homeLatestAt,
      eventType
    });
    if (!result || typeof result.status !== 'string') {
      throw new TypeError('notification Workflow comment processor returned an invalid result');
    }
    const checkpoint = result.checkpoint && typeof result.checkpoint === 'object'
      ? result.checkpoint : null;
    return {
      status: result.status,
      reason: result.reason ?? null,
      commentId: result.processed?.commentId ?? null,
      notificationId: result.processed?.notificationId ?? null,
      checkpoint: checkpoint ? {
        cursor: checkpoint.cursor ?? null,
        nextCursor: checkpoint.nextCursor ?? null,
        hasMoreSelected: checkpoint.hasMoreSelected === true,
        hasMorePages: checkpoint.hasMorePages === true,
        readFailed: checkpoint.readFailed === true,
        limit: checkpoint.limit ?? 50
      } : null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });

  if (!persisted || typeof persisted !== 'object' ||
      typeof persisted.status !== 'string' || !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification Workflow comment step returned an invalid checkpoint');
  }
  if (!['processed', 'no-eligible-comment', 'retry-marked', 'deferred', 'failed'].includes(persisted.status)) {
    throw new TypeError('notification Workflow comment step returned an unsupported status');
  }
  const checkpoint = persisted.checkpoint;
  if (['processed', 'no-eligible-comment', 'retry-marked'].includes(persisted.status) && !checkpoint) {
    throw new TypeError('notification Workflow comment completion lacks its durable checkpoint');
  }

  if (persisted.status === 'deferred' || persisted.status === 'failed' ||
      (persisted.status === 'no-eligible-comment' && checkpoint.hasMoreSelected) ||
      (persisted.status === 'processed' && checkpoint.hasMoreSelected && state.ordinal >= 44)) {
    const held = advanceHeartbeatWorkflowEnvelope(current, {
      phase: 'notification-comment',
      workUnit: current.workUnit,
      cursor: current.cursor,
      completedWorkUnit: false,
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: persisted.status === 'no-eligible-comment' ? 'held' : persisted.status,
      reason: persisted.reason ?? (checkpoint?.hasMoreSelected
        ? (persisted.status === 'processed'
          ? 'notification-comment-step-ceiling-reached'
          : 'reported-comments-remain-but-none-are-visible-yet') : null),
      envelope: held,
      commentResult: Object.freeze({
        commentId: persisted.commentId,
        notificationId: persisted.notificationId,
        checkpoint
      }),
      stepName
    });
  }

  const nextState = {
    ...state,
    pageCursor: checkpoint.cursor ?? null,
    ordinal: state.ordinal + 1
  };
  const nextWorkUnit = persisted.status === 'processed' && checkpoint.hasMoreSelected
    ? {
        kind: 'notification-comment',
        recordId: notificationCommentWorkUnitId(safePostId, nextState.pageCursor, nextState.ordinal)
      }
    : {
        kind: 'notification-page',
        recordId: notificationCommentCommitWorkUnitId(safePostId, checkpoint.cursor)
      };
  const nextPhase = nextWorkUnit.kind === 'notification-comment'
    ? 'notification-comment' : 'notification-cursor-commit';
  const nextCursor = nextWorkUnit.kind === 'notification-comment'
    ? { ...current.cursor, notificationComment: nextState }
    : {
        ...current.cursor,
        notificationComment: {
          ...state,
          pageCursor: checkpoint.cursor ?? null,
          expectedCursor: checkpoint.cursor ?? null,
          nextCursor: checkpoint.nextCursor ?? null,
          hasMorePages: checkpoint.hasMorePages
        }
      };
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(current, {
    phase: nextPhase,
    workUnit: nextWorkUnit,
    cursor: nextCursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    envelope: nextEnvelope,
    commentResult: Object.freeze({
      commentId: persisted.commentId,
      notificationId: persisted.notificationId,
      checkpoint
    }),
    stepName
  });
}

/**
 * Commit a post's comment cursor in its own durable step, only after the
 * synchroniser confirms that every selected comment has a processed marker.
 */
export async function runNotificationCommentCursorCommitStep({
  step,
  envelope,
  env,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification Workflow comment cursor commit requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const state = current.cursor?.notificationComment;
  if (current.phase !== 'notification-cursor-commit' ||
      current.workUnit?.kind !== 'notification-page' ||
      !state || typeof state.postId !== 'string' ||
      current.workUnit.recordId !== notificationCommentCommitWorkUnitId(
        state.postId, state.expectedCursor ?? null
      )) {
    throw new TypeError('notification Workflow cursor commit envelope does not identify a post checkpoint');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, commitResult: null });
  }

  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof runtime.ports?.notifications?.commitCommentPageWorkUnit !== 'function') {
      throw new TypeError('notification Workflow runtime is missing comment cursor commit or budget snapshot support');
    }
    const committed = await runtime.ports.notifications.commitCommentPageWorkUnit({
      postId: state.postId,
      expectedCursor: state.expectedCursor ?? null
    });
    return {
      committed,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted !== 'object' ||
      !persisted.committed || typeof persisted.committed.status !== 'string' ||
      !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification comment cursor commit returned an invalid checkpoint');
  }
  if (persisted.committed.status !== 'committed' || persisted.committed.committed !== true) {
    const held = advanceHeartbeatWorkflowEnvelope(current, {
      phase: 'notification-cursor-commit',
      workUnit: current.workUnit,
      cursor: current.cursor,
      completedWorkUnit: false,
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: persisted.committed.status,
      reason: persisted.committed.reason ?? null,
      envelope: held,
      commitResult: persisted.committed,
      stepName
    });
  }
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(current, {
    phase: 'notification-comment',
    workUnit: null,
    cursor: {
      ...current.cursor,
      notificationComment: {
        ...state,
        pageCursor: persisted.committed.cursor,
        expectedCursor: null,
        nextCursor: null,
        hasMorePages: persisted.committed.hasMorePages === true,
        ordinal: 0
      }
    },
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: 'committed',
    envelope: nextEnvelope,
    commitResult: persisted.committed,
    stepName
  });
}

/**
 * Process the bounded post inventory one post/comment unit at a time.
 *
 * Queue selection, each selected comment, each comment-cursor commit and the
 * final scan-cursor commit are separate zero-retry durable steps. Saved public
 * notification context stays in the queue step result, never in the envelope.
 */
export async function runNotificationPostSelectionWorkflow({
  step,
  envelope,
  env,
  now,
  homeActivityRows = [],
  currentPagePostIds = [],
  limit = 9,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  const selected = await runNotificationPostQueueSelectionStep({
    step, envelope, env, now, homeActivityRows, currentPagePostIds, limit, runtimeFactory
  });
  let current = selected.envelope;
  if (selected.status !== 'available') {
    return Object.freeze({
      status: selected.status,
      reason: selected.reason ?? null,
      envelope: current,
      postsProcessed: 0,
      hasMore: selected.hasMore,
      remainingCount: selected.remainingCount,
      nextScanCursor: selected.nextScanCursor
    });
  }
  let postsProcessed = 0;
  let replyWorkPendingCount = selected.posts.reduce((sum, post) => {
    const count = post.pendingNotificationCount ?? post.pendingNotifications?.length ?? 0;
    return sum + (Number.isInteger(count) && count > 0 ? count : 0);
  }, 0);
  for (const post of selected.posts) {
    const knownNotifiedCommentIds = new Set(
      Array.isArray(post.postNotifiedCommentIds) ? post.postNotifiedCommentIds : []
    );
    let pageCursor = post.pageCursor ?? null;
    let postComplete = false;
    while (!postComplete) {
      if (current.stepCount >= 45) {
        return Object.freeze({
          status: 'step-ceiling',
          envelope: current,
          postsProcessed,
          replyWorkPendingCount,
          hasMore: true,
          remainingCount: Math.max(1, selected.remainingCount),
          nextScanCursor: selected.nextScanCursor
        });
      }
      const commentState = { postId: post.postId, pageCursor, ordinal: 0 };
      current = createHeartbeatWorkflowEnvelope({
        ...current,
        phase: 'notification-comment',
        workUnit: {
          kind: 'notification-comment',
          recordId: notificationCommentWorkUnitId(post.postId, pageCursor, 0)
        },
        cursor: { ...current.cursor, notificationComment: commentState }
      });

      while (current.phase === 'notification-comment' &&
          current.workUnit?.kind === 'notification-comment') {
        const comment = await runNotificationCommentWorkUnitStep({
          step,
          envelope: current,
          postId: post.postId,
          postWorkItem: post,
          env,
          now,
          runtimeFactory
        });
        current = comment.envelope;
        const newlyNotifiedCommentId = comment.commentResult?.commentId;
        if (comment.status === 'processed' && typeof newlyNotifiedCommentId === 'string' &&
            newlyNotifiedCommentId.trim() && !knownNotifiedCommentIds.has(newlyNotifiedCommentId)) {
          replyWorkPendingCount += 1;
          knownNotifiedCommentIds.add(newlyNotifiedCommentId);
        }
        if (!['processed', 'no-eligible-comment', 'retry-marked'].includes(comment.status)) {
          return Object.freeze({
            status: comment.status,
            reason: comment.reason ?? null,
            envelope: current,
            postsProcessed,
            replyWorkPendingCount,
            hasMore: true,
            remainingCount: Math.max(1, selected.remainingCount),
            nextScanCursor: selected.nextScanCursor
          });
        }
      }

      if (current.phase !== 'notification-cursor-commit' ||
          current.workUnit?.kind !== 'notification-page') {
        return Object.freeze({
          status: 'held',
          reason: 'notification-comment-cursor-commit-not-ready',
          envelope: current,
          postsProcessed,
          replyWorkPendingCount,
          hasMore: true,
          remainingCount: Math.max(1, selected.remainingCount),
          nextScanCursor: selected.nextScanCursor
        });
      }
      const committed = await runNotificationCommentCursorCommitStep({
        step, envelope: current, env, runtimeFactory
      });
      current = committed.envelope;
      if (committed.status !== 'committed') {
        return Object.freeze({
          status: committed.status,
          reason: committed.reason ?? null,
          envelope: current,
          postsProcessed,
          replyWorkPendingCount,
          hasMore: true,
          remainingCount: Math.max(1, selected.remainingCount),
          nextScanCursor: selected.nextScanCursor
        });
      }
      const commentCursor = current.cursor?.notificationComment;
      if (commentCursor?.hasMorePages === true) {
        if (typeof commentCursor.pageCursor !== 'string' || !commentCursor.pageCursor.trim()) {
          return Object.freeze({
            status: 'failed',
            reason: 'notification-comment-next-page-cursor-missing',
            envelope: current,
            postsProcessed,
            replyWorkPendingCount,
            hasMore: true,
            remainingCount: Math.max(1, selected.remainingCount),
            nextScanCursor: selected.nextScanCursor
          });
        }
        pageCursor = commentCursor.pageCursor;
      } else {
        postComplete = true;
      }
    }
    postsProcessed += 1;

    // Match the legacy synchroniser: only a completed normal-scan post may
    // advance the forward cursor. Prioritised saved-notification/retry work is independent
    // and must never rewind that cursor. Commit each normal post immediately
    // after its own comment pages are durably complete, so a later retry
    // failure cannot make already-completed normal posts repeat next wake.
    if (post.isPrioritizedRetry !== true) {
      if (current.stepCount >= 45) {
        return Object.freeze({
          status: 'step-ceiling',
          envelope: current,
          postsProcessed,
          replyWorkPendingCount,
          hasMore: true,
          remainingCount: Math.max(1, selected.remainingCount),
          nextScanCursor: selected.nextScanCursor
        });
      }
      const active = createHeartbeatWorkflowEnvelope({
        ...current,
        phase: 'notification-page',
        workUnit: {
          kind: 'notification-page',
          recordId: 'post-queue-scan-cursor-commit:' + post.postId
        }
      });
      const persisted = await step.do(
        getHeartbeatWorkflowStepName(active),
        getHeartbeatWorkflowStepOptions(),
        async () => {
          const runtime = runtimeFactory(env, {
            workProfile: active.workProfile,
            budgetScopeId: active.scopeId,
            subrequestBudgetSnapshot: active.subrequestBudgetSnapshot
          });
          if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
              typeof runtime.ports?.notifications?.commitPostQueueWorkUnit !== 'function') {
            throw new TypeError('notification Workflow runtime is missing post queue cursor commit support');
          }
          const committed = await runtime.ports.notifications.commitPostQueueWorkUnit({
            nextScanCursor: post.postId
          });
          return { committed, subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot() };
        }
      );
      if (!persisted || typeof persisted !== 'object' ||
          !persisted.committed || typeof persisted.committed.status !== 'string' ||
          !persisted.subrequestBudgetSnapshot) {
        throw new TypeError('durable notification post scan cursor commit returned an invalid checkpoint');
      }
      if (persisted.committed.status !== 'committed' || persisted.committed.committed !== true) {
        const held = advanceHeartbeatWorkflowEnvelope(active, {
          phase: 'notification-page',
          workUnit: active.workUnit,
          cursor: current.cursor,
          completedWorkUnit: false,
          subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
        });
        return Object.freeze({
          status: persisted.committed.status,
          reason: persisted.committed.reason ?? 'notification-post-queue-scan-cursor-commit-failed',
          envelope: held,
          postsProcessed,
          replyWorkPendingCount,
          hasMore: true,
          remainingCount: Math.max(1, selected.remainingCount),
          nextScanCursor: selected.nextScanCursor
        });
      }
      current = advanceHeartbeatWorkflowEnvelope(active, {
        phase: 'notification-page',
        workUnit: null,
        cursor: current.cursor,
        completedWorkUnit: true,
        subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
      });
    }
  }

  return Object.freeze({
    status: selected.hasMore || selected.remainingCount > 0 ? 'more-pending'
      : replyWorkPendingCount > 0 ? 'reply-work-pending' : 'complete',
    envelope: current,
    postsProcessed,
    replyWorkPendingCount,
    hasMore: selected.hasMore,
    remainingCount: selected.remainingCount,
    nextScanCursor: selected.nextScanCursor
  });
}

/**
 * Select exactly one due, already-saved public comment reply. The selected
 * notification ID is retained in a durable step result and compact envelope;
 * comment text and draft content never enter the envelope.
 */
export async function runNotificationReplySelectionStep({
  step,
  envelope,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification reply selection requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const checkedAt = validTimestamp(now);
  if (current.phase !== 'notification-page' || current.workUnit !== null) {
    throw new TypeError('notification reply selection must follow completed post processing');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, notificationId: null });
  }
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-reply',
    workUnit: { kind: 'notification-reply', recordId: 'select' }
  });
  const persisted = await step.do(
    getHeartbeatWorkflowStepName(active),
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: current.workProfile,
        budgetScopeId: current.scopeId,
        subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
          typeof runtime.ports?.notifications?.selectReplyWorkUnit !== 'function') {
        throw new TypeError('notification Workflow runtime is missing reply selection or budget snapshot support');
      }
      const result = await runtime.ports.notifications.selectReplyWorkUnit({ checkedAt });
      if (!result || !['available', 'empty', 'unavailable'].includes(result.status)) {
        throw new TypeError('notification reply selector returned an invalid result');
      }
      if (result.status === 'available' &&
          (typeof result.notificationId !== 'string' || !result.notificationId.trim() ||
           result.notificationId.length > 200 || /[\u0000-\u001f]/u.test(result.notificationId))) {
        throw new TypeError('notification reply selector returned an invalid notification ID');
      }
      return {
        status: result.status,
        reason: result.reason ?? null,
        notificationId: result.notificationId ?? null,
        selectedCount: Number.isInteger(result.selectedCount) ? result.selectedCount : null,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
  );
  if (!persisted || typeof persisted !== 'object' ||
      !['available', 'empty', 'unavailable'].includes(persisted.status) ||
      !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification reply selection returned an invalid checkpoint');
  }
  if (persisted.status === 'unavailable') {
    const held = advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'notification-reply',
      workUnit: active.workUnit,
      cursor: current.cursor,
      completedWorkUnit: false,
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: 'unavailable',
      reason: persisted.reason,
      envelope: held,
      notificationId: null
    });
  }
  if (persisted.status === 'empty') {
    const completed = advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'notification-page',
      workUnit: null,
      cursor: current.cursor,
      completedWorkUnit: true,
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: 'empty',
      envelope: completed,
      notificationId: null,
      selectedCount: persisted.selectedCount
    });
  }
  const notificationId = persisted.notificationId;
  const selected = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'notification-reply',
    workUnit: {
      kind: 'notification-reply',
      recordId: notificationReplyWorkUnitId(notificationId)
    },
    cursor: {
      ...(current.cursor ?? {}),
      notificationReply: { notificationId }
    },
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: 'available',
    envelope: selected,
    notificationId,
    selectedCount: persisted.selectedCount
  });
}

/**
 * Draft one reply for the selected public notification. AI attempt reservation,
 * policy checks, deterministic job persistence and notification linkage are
 * performed by the synchroniser inside one zero-retry durable step.
 */
/**
 * Acknowledge at most one completed notification reply, and only after the
 * synchronizer rechecks its authoritative green-Verified rendered readback.
 * Selection and acknowledgement share one zero-retry durable unit; the saved
 * result contains IDs and status only, never comment or draft text.
 */
/**
 * Persist externally captured Firecrawl proof for one completed notification
 * reply. This step does not fetch pages or submit public actions; it only
 * records bounded badge/visibility metadata after the capture has been made.
 */
export async function runNotificationReplyRenderedReadbackStep({
  step,
  envelope,
  replyJobId,
  renderedReadbackEvidence,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('rendered notification reply readback requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const recordedAt = validTimestamp(now);
  const safeReplyJobId = typeof replyJobId === 'string' ? replyJobId.trim() : '';
  if (current.phase !== 'notification-page' || current.workUnit !== null) {
    throw new TypeError('rendered notification reply readback requires a clear notification-page envelope');
  }
  if (!recordedAt || !safeReplyJobId || safeReplyJobId.length > 200 ||
      /[\u0000-\u001f]/u.test(safeReplyJobId)) {
    throw new TypeError('rendered notification reply readback requires a valid job ID and timestamp');
  }
  const evidence = renderedReadbackEvidence && typeof renderedReadbackEvidence === 'object' &&
      !Array.isArray(renderedReadbackEvidence)
    ? renderedReadbackEvidence : null;
  const validEvidenceId = value => typeof value === 'string' && value.trim() &&
    value.length <= 160 && !/[\u0000-\u001f]/u.test(value);
  const capturedAt = validTimestamp(evidence?.capturedAt);
  if (!evidence || evidence.source !== 'firecrawl-rendered-comments' ||
      evidence.available !== true || evidence.visible !== true ||
      evidence.threadListed !== true ||
      !validEvidenceId(evidence.postId) ||
      !validEvidenceId(evidence.parentCommentId) ||
      !validEvidenceId(evidence.replyCommentId) ||
      evidence.verificationBadge !== 'Verified' ||
      evidence.verificationBadgeColor !== 'green' ||
      !capturedAt || Date.parse(capturedAt) > Date.parse(recordedAt)) {
    return Object.freeze({
      status: 'held',
      reason: 'rendered-verified-public-readback-not-confirmed',
      envelope: current,
      replyJobId: safeReplyJobId,
      renderedReadbackEvidence: null
    });
  }
  if (current.stepCount >= 45) {
    return Object.freeze({
      status: 'step-ceiling',
      envelope: current,
      replyJobId: safeReplyJobId,
      renderedReadbackEvidence: null
    });
  }

  const safeEvidence = Object.freeze({
    source: 'firecrawl-rendered-comments',
    available: true,
    visible: true,
    threadListed: true,
    postId: evidence.postId,
    parentCommentId: evidence.parentCommentId,
    replyCommentId: evidence.replyCommentId,
    verificationBadge: 'Verified',
    verificationBadgeColor: 'green',
    capturedAt
  });
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-reply',
    workUnit: {
      kind: 'notification-reply',
      recordId: 'rendered-readback:' + safeReplyJobId
    }
  });
  const persisted = await step.do(
    getHeartbeatWorkflowStepName(active),
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: current.workProfile,
        budgetScopeId: current.scopeId,
        subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
          typeof runtime.ports?.notifications?.recordRenderedReplyReadbackWorkUnit !== 'function') {
        throw new TypeError('notification Workflow runtime is missing rendered reply evidence persistence');
      }
      const result = await runtime.ports.notifications.recordRenderedReplyReadbackWorkUnit({
        replyJobId: safeReplyJobId,
        renderedReadbackEvidence: safeEvidence,
        recordedAt
      });
      if (!result || !['recorded', 'held', 'conflict', 'not-found', 'unavailable'].includes(result.status)) {
        throw new TypeError('rendered notification reply readback returned an invalid result');
      }
      return {
        status: result.status,
        reason: result.reason ?? null,
        replyJobId: result.replyJobId ?? safeReplyJobId,
        renderedReadbackEvidence: result.status === 'recorded'
          ? result.renderedReadbackEvidence ?? safeEvidence : null,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
  );
  if (!persisted || typeof persisted !== 'object' ||
      !['recorded', 'held', 'conflict', 'not-found', 'unavailable'].includes(persisted.status) ||
      !persisted.subrequestBudgetSnapshot ||
      persisted.replyJobId !== safeReplyJobId) {
    throw new TypeError('durable rendered notification reply readback returned an invalid checkpoint');
  }
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'notification-page',
    workUnit: null,
    completedWorkUnit: true,
    cursor: current.cursor,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    reason: persisted.reason ?? null,
    replyJobId: safeReplyJobId,
    renderedReadbackEvidence: persisted.renderedReadbackEvidence ?? null,
    envelope: next
  });
}

function normalizedRenderedReplyEvidence(value, checkedAt) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const id = candidate => typeof candidate === 'string' && candidate.trim() &&
    candidate.length <= 160 && !/[\u0000-\u001f]/u.test(candidate);
  const capturedAt = Date.parse(value.capturedAt ?? '');
  const checkedAtMs = Date.parse(checkedAt);
  if (value.source !== 'firecrawl-rendered-comments' ||
      value.available !== true || value.visible !== true || value.threadListed !== true ||
      !id(value.postId) || !id(value.parentCommentId) || !id(value.replyCommentId) ||
      value.verificationBadge !== 'Verified' || value.verificationBadgeColor !== 'green' ||
      !Number.isFinite(capturedAt) || capturedAt > checkedAtMs) return null;
  return Object.freeze({
    source: value.source,
    available: true,
    visible: true,
    threadListed: true,
    postId: value.postId.trim(),
    parentCommentId: value.parentCommentId.trim(),
    replyCommentId: value.replyCommentId.trim(),
    verificationBadge: value.verificationBadge,
    verificationBadgeColor: value.verificationBadgeColor,
    capturedAt: new Date(capturedAt).toISOString()
  });
}

/**
 * Persist one Firecrawl-rendered public-thread capture after the authoritative
 * API readback. Only the compact badge and identity evidence enters Workflow
 * history; original post/comment/reply text is never accepted here.
 */
export async function runNotificationReplyRenderedReadbackStep({
  step,
  envelope,
  replyJobId,
  renderedReadbackEvidence,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('rendered notification reply readback requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const recordedAt = validTimestamp(now);
  const safeReplyJobId = typeof replyJobId === 'string' ? replyJobId.trim() : '';
  const evidence = normalizedRenderedReplyEvidence(renderedReadbackEvidence, recordedAt);
  if (!safeReplyJobId || safeReplyJobId.length > 200 ||
      /[\u0000-\u001f]/u.test(safeReplyJobId)) {
    throw new TypeError('rendered notification reply readback requires a valid reply job ID');
  }
  if (!evidence) {
    return Object.freeze({
      status: 'held',
      reason: 'rendered-verified-public-readback-not-confirmed',
      replyJobId: safeReplyJobId,
      renderedReadbackEvidence: null,
      envelope: current
    });
  }
  if (current.phase !== 'notification-page' || current.workUnit !== null) {
    throw new TypeError('rendered reply readback must follow completed notification post work');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({
      status: 'step-ceiling',
      envelope: current,
      replyJobId: safeReplyJobId,
      renderedReadbackEvidence: null
    });
  }
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-reply',
    workUnit: {
      kind: 'notification-reply',
      recordId: 'rendered-' + notificationReplyWorkUnitId(safeReplyJobId).slice(6)
    }
  });
  const stepName = getHeartbeatWorkflowStepName(active);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    const record = runtime?.ports?.notifications?.recordRenderedReplyReadbackWorkUnit;
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof record !== 'function') {
      throw new TypeError('notification Workflow runtime is missing rendered reply evidence persistence');
    }
    const result = await record({
      replyJobId: safeReplyJobId,
      renderedReadbackEvidence: evidence,
      recordedAt
    });
    if (!result || !['recorded', 'held', 'unavailable'].includes(result.status)) {
      throw new TypeError('rendered notification reply evidence persistence returned an invalid result');
    }
    return {
      status: result.status,
      reason: result.reason ?? null,
      replyJobId: safeReplyJobId,
      renderedReadbackEvidence: result.status === 'recorded' ? evidence : null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || !['recorded', 'held', 'unavailable'].includes(persisted.status) ||
      !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable rendered reply evidence returned an invalid checkpoint');
  }
  const completed = persisted.status === 'recorded';
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: completed ? 'notification-page' : 'notification-reply',
    workUnit: completed ? null : active.workUnit,
    cursor: current.cursor,
    completedWorkUnit: completed,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    reason: persisted.reason,
    replyJobId: persisted.replyJobId,
    renderedReadbackEvidence: persisted.renderedReadbackEvidence,
    envelope: next,
    stepName
  });
}

export async function runNotificationReplyAcknowledgementStep({
  step,
  envelope,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification reply acknowledgement requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const checkedAt = validTimestamp(now);
  if (current.phase !== 'notification-page' || current.workUnit !== null) {
    throw new TypeError('notification reply acknowledgement must follow completed post processing');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, notificationId: null, replyJobId: null });
  }
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-reply',
    workUnit: { kind: 'notification-reply', recordId: 'acknowledgement-scan' }
  });
  const stepName = getHeartbeatWorkflowStepName(active);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    const notifications = runtime?.ports?.notifications;
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof notifications?.selectReplyAcknowledgementWorkUnit !== 'function' ||
        typeof notifications?.acknowledgeReplyWorkUnit !== 'function') {
      throw new TypeError('notification Workflow runtime is missing verified reply acknowledgement support');
    }
    const selected = await notifications.selectReplyAcknowledgementWorkUnit({ checkedAt });
    if (!selected || !['available', 'empty', 'unavailable'].includes(selected.status)) {
      throw new TypeError('notification reply acknowledgement selector returned an invalid result');
    }
    let result = selected;
    if (selected.status === 'available') {
      if (typeof selected.notificationId !== 'string' || !selected.notificationId.trim() ||
          selected.notificationId.length > 200 || /[\u0000-\u001f]/u.test(selected.notificationId) ||
          typeof selected.replyJobId !== 'string' || !selected.replyJobId.trim() ||
          selected.replyJobId.length > 200 || /[\u0000-\u001f]/u.test(selected.replyJobId)) {
        throw new TypeError('notification reply acknowledgement selector returned invalid IDs');
      }
      if (!selected.renderedReadbackEvidence ||
          typeof selected.renderedReadbackEvidence !== 'object' ||
          Array.isArray(selected.renderedReadbackEvidence)) {
        throw new TypeError('notification reply acknowledgement selector omitted rendered verification evidence');
      }
      result = await notifications.acknowledgeReplyWorkUnit({
        notificationId: selected.notificationId,
        replyJobId: selected.replyJobId,
        acknowledgedAt: checkedAt,
        renderedReadbackEvidence: selected.renderedReadbackEvidence
      });
      if (!result || !['acknowledged', 'already-acknowledged', 'held', 'conflict',
        'terminal', 'not-found', 'not-supported', 'unavailable'].includes(result.status)) {
        throw new TypeError('notification reply acknowledgement returned an invalid result');
      }
    }
    return {
      status: result.status,
      reason: result.reason ?? null,
      notificationId: result.notificationId ?? selected.notificationId ?? null,
      replyJobId: result.replyJobId ?? selected.replyJobId ?? null,
      acknowledgedAt: result.acknowledgedAt ?? null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted !== 'object' ||
      !['empty', 'unavailable', 'acknowledged', 'already-acknowledged', 'held',
        'conflict', 'terminal', 'not-found', 'not-supported'].includes(persisted.status) ||
      !persisted.subrequestBudgetSnapshot ||
      (persisted.notificationId !== null && (typeof persisted.notificationId !== 'string' ||
        persisted.notificationId.length > 200)) ||
      (persisted.replyJobId !== null && (typeof persisted.replyJobId !== 'string' ||
        persisted.replyJobId.length > 200))) {
    throw new TypeError('durable notification reply acknowledgement returned an invalid checkpoint');
  }
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'notification-page',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    reason: persisted.reason,
    notificationId: persisted.notificationId,
    replyJobId: persisted.replyJobId,
    acknowledgedAt: persisted.acknowledgedAt,
    envelope: next,
    stepName
  });
}

export async function runNotificationReplyDraftStep({
  step,
  envelope,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification reply draft requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const checkedAt = validTimestamp(now);
  const notificationId = current.cursor?.notificationReply?.notificationId;
  if (current.phase !== 'notification-reply' ||
      current.workUnit?.kind !== 'notification-reply' ||
      typeof notificationId !== 'string' || !notificationId.trim() ||
      notificationId.length > 200 || /[\u0000-\u001f]/u.test(notificationId) ||
      current.workUnit.recordId !== notificationReplyWorkUnitId(notificationId)) {
    throw new TypeError('notification reply draft envelope does not identify its selected notification');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, jobId: null });
  }
  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFactory(env, {
      workProfile: current.workProfile,
      budgetScopeId: current.scopeId,
      subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
    });
    if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
        typeof runtime.ports?.notifications?.draftReplyWorkUnit !== 'function') {
      throw new TypeError('notification Workflow runtime is missing reply drafting or budget snapshot support');
    }
    const result = await runtime.ports.notifications.draftReplyWorkUnit({
      notificationId,
      checkedAt
    });
    const allowedStatuses = [
      'queued', 'already-handled', 'held', 'expired', 'not-supported', 'invalid',
      'not-found', 'unavailable', 'no-action'
    ];
    const draftAttempts = result?.draftAttempts ?? 0;
    const draftAccepted = result?.draftAccepted ?? 0;
    const jobId = result?.jobId ?? null;
    if (!result || !allowedStatuses.includes(result.status) ||
        !Number.isInteger(draftAttempts) || draftAttempts < 0 || draftAttempts > 1 ||
        !Number.isInteger(draftAccepted) || draftAccepted < 0 || draftAccepted > draftAttempts ||
        (jobId !== null && (typeof jobId !== 'string' || !jobId.trim() || jobId.length > 200))) {
      throw new TypeError('notification reply draft operation returned an invalid result');
    }
    return {
      status: result.status,
      reason: result.reason ?? null,
      jobId,
      draftAttempts,
      draftAccepted,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted !== 'object' ||
      !['queued', 'already-handled', 'held', 'expired', 'not-supported', 'invalid',
        'not-found', 'unavailable', 'no-action'].includes(persisted.status) ||
      !persisted.subrequestBudgetSnapshot ||
      !Number.isInteger(persisted.draftAttempts) || persisted.draftAttempts < 0 || persisted.draftAttempts > 1 ||
      !Number.isInteger(persisted.draftAccepted) || persisted.draftAccepted < 0 ||
      persisted.draftAccepted > persisted.draftAttempts ||
      (persisted.jobId !== null && (typeof persisted.jobId !== 'string' ||
        !persisted.jobId.trim() || persisted.jobId.length > 200))) {
    throw new TypeError('durable notification reply draft returned an invalid checkpoint');
  }
  const mustHold = persisted.status === 'unavailable' ||
    (persisted.status === 'held' && persisted.reason === 'notification-expiry-not-confirmed');
  const next = advanceHeartbeatWorkflowEnvelope(current, {
    phase: mustHold ? 'notification-reply' : 'notification-page',
    workUnit: mustHold ? current.workUnit : null,
    cursor: mustHold
      ? current.cursor
      : {
          ...(current.cursor ?? {}),
          notificationReply: null
        },
    completedWorkUnit: !mustHold,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.status,
    reason: persisted.reason,
    envelope: next,
    jobId: persisted.jobId,
    draftAttempts: persisted.draftAttempts,
    draftAccepted: persisted.draftAccepted,
    stepName
  });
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
      ? deduplicateInboxItems(result.page?.publicItems) : null;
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


function inboxPageWorkUnitId(cursor) {
  const identity = cursor ?? 'first-page';
  let hash = 2166136261;
  for (let index = 0; index < identity.length; index += 1) {
    hash ^= identity.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return 'inbox-page:' + (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Read one inbox page, persist each public event as its own durable step, and
 * commit the page cursor only after every event step has completed.
 *
 * Only deduplicated publicItems are returned from the page-read step. Private
 * message content is therefore not copied into Workflow step storage. A failed
 * item leaves the source cursor untouched; the next natural Workflow can
 * safely replay earlier deterministic saves.
 */
/**
 * Commit the inbox page cursor only after downstream comment and reply work
 * has completed. The cursor descriptor is durable workflow data; private
 * message content and reply text never enter this step.
 */
export async function runNotificationInboxPageCursorCommitStep({
  step,
  envelope,
  pageCommit,
  env,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification inbox cursor commit requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.phase !== 'notification-page' || current.workUnit !== null) {
    throw new TypeError('notification inbox cursor commit requires a clear notification-page envelope');
  }
  if (!pageCommit || typeof pageCommit !== 'object' || Array.isArray(pageCommit) ||
      !Object.hasOwn(pageCommit, 'pageCursorAtStart') ||
      !Object.hasOwn(pageCommit, 'nextCursor') ||
      typeof pageCommit.hasMore !== 'boolean' ||
      typeof pageCommit.pageFullyProcessed !== 'boolean') {
    throw new TypeError('notification inbox cursor commit descriptor is invalid');
  }
  const pageCursorAtStart = pageCommit.pageCursorAtStart;
  const nextCursor = pageCommit.nextCursor;
  const validCursor = value => value === null ||
    (typeof value === 'string' && value.length <= 512 && !/[\u0000-\u001f]/u.test(value));
  if (!validCursor(pageCursorAtStart) || !validCursor(nextCursor) ||
      (pageCommit.hasMore && (!nextCursor || nextCursor === pageCursorAtStart))) {
    throw new TypeError('notification inbox cursor commit descriptor contains an invalid cursor');
  }
  if (current.stepCount >= 45) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, cursorCommit: null });
  }

  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-cursor-commit',
    workUnit: {
      kind: 'notification-page',
      recordId: 'commit:' + inboxPageWorkUnitId(pageCursorAtStart)
    }
  });
  const persisted = await step.do(
    getHeartbeatWorkflowStepName(active),
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: current.workProfile,
        budgetScopeId: current.scopeId,
        subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
          typeof runtime.ports?.notifications?.commitInboxPageWorkUnit !== 'function') {
        throw new TypeError('notification Workflow runtime is missing its cursor commit or budget snapshot');
      }
      const committed = await runtime.ports.notifications.commitInboxPageWorkUnit({
        pageFullyProcessed: pageCommit.pageFullyProcessed,
        pageCursorAtStart,
        nextPageCursor: nextCursor,
        hasMore: pageCommit.hasMore
      });
      return {
        committed,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
  );
  if (!persisted || typeof persisted !== 'object' ||
      !persisted.committed || typeof persisted.committed.status !== 'string' ||
      !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable notification inbox cursor commit returned an invalid checkpoint');
  }

  if (persisted.committed.status === 'committed') {
    const persistedPageCursor = persisted.committed.pageCursorHasMore ? nextCursor : null;
    const completed = advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'notification-page',
      workUnit: null,
      completedWorkUnit: true,
      cursor: { notificationPageCursor: persistedPageCursor },
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: 'committed',
      envelope: completed,
      persistedPageCursor,
      cursorCommit: persisted.committed
    });
  }

  if (persisted.committed.status === 'held') {
    const cursorPersisted = persisted.committed.pageCursorPersisted === true;
    const held = advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'notification-page',
      workUnit: null,
      completedWorkUnit: true,
      cursor: {
        notificationPageCursor: cursorPersisted
          ? (persisted.committed.pageCursorHasMore ? nextCursor : null)
          : pageCursorAtStart
      },
      subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status: 'held',
      reason: persisted.committed.reason ?? null,
      envelope: held,
      persistedPageCursor: cursorPersisted
        ? (persisted.committed.pageCursorHasMore ? nextCursor : null) : pageCursorAtStart,
      cursorCommit: persisted.committed
    });
  }

  const failed = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'notification-cursor-commit',
    workUnit: active.workUnit,
    completedWorkUnit: false,
    cursor: current.cursor,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({
    status: persisted.committed.status,
    reason: persisted.committed.reason ?? 'notification-inbox-cursor-commit-failed',
    envelope: failed,
    persistedPageCursor: pageCursorAtStart,
    cursorCommit: persisted.committed
  });
}

export async function runNotificationInboxPageWorkflow({
  step,
  envelope,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime,
  pageLimit = 10,
  deferCursorCommit = false
} = {}) {
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const observedAt = validTimestamp(now);
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('notification Workflow page requires durable step.do');
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('notification Workflow runtime factory is required');
  }
  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 20) {
    throw new RangeError('notification Workflow page limit must be from 1 to 20');
  }
  if (current.workUnit !== null) {
    throw new TypeError('notification Workflow page requires an envelope with no active work unit');
  }

  const remainingSteps = 45 - current.stepCount;
  if (remainingSteps < 3) {
    return Object.freeze({ status: 'step-ceiling', envelope: current, processedItems: 0 });
  }
  const readLimit = Math.min(pageLimit, remainingSteps - 2);
  const cursorWasSupplied = current.cursor !== null &&
    Object.hasOwn(current.cursor, 'notificationPageCursor');
  const suppliedCursor = cursorWasSupplied
    ? current.cursor.notificationPageCursor : null;
  if (suppliedCursor !== null &&
      (typeof suppliedCursor !== 'string' || suppliedCursor.length > 512 ||
       /[\u0000-\u001f]/u.test(suppliedCursor))) {
    throw new TypeError('notification Workflow page cursor is invalid');
  }
  const pageUnit = Object.freeze({
    kind: 'notification-page',
    recordId: inboxPageWorkUnitId(suppliedCursor)
  });
  let active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'notification-page',
    workUnit: pageUnit,
    cursor: { notificationPageCursor: suppliedCursor }
  });

  const pageOutcome = await step.do(
    getHeartbeatWorkflowStepName(active),
    getHeartbeatWorkflowStepOptions(),
    async () => {
      const runtime = runtimeFactory(env, {
        workProfile: current.workProfile,
        budgetScopeId: current.scopeId,
        subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
      });
      if (!runtime || typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
          typeof runtime.ports?.notifications?.readInboxPageWorkUnit !== 'function') {
        throw new TypeError('notification Workflow runtime is missing its inbox reader or budget snapshot');
      }
      let pageCursorAtStart = suppliedCursor;
      if (!cursorWasSupplied) {
        if (typeof runtime.ports.notifications.getInboxPageCursorWorkUnit !== 'function') {
          throw new TypeError('notification Workflow runtime cannot restore the durable inbox page cursor');
        }
        pageCursorAtStart = await runtime.ports.notifications.getInboxPageCursorWorkUnit();
      }
      if (pageCursorAtStart !== null &&
          (typeof pageCursorAtStart !== 'string' || pageCursorAtStart.length > 512 ||
           /[\u0000-\u001f]/u.test(pageCursorAtStart))) {
        throw new TypeError('durable notification inbox page cursor is invalid');
      }
      const read = await runtime.ports.notifications.readInboxPageWorkUnit({
        cursor: pageCursorAtStart,
        limit: readLimit
      });
      if (!read || typeof read.status !== 'string') {
        throw new TypeError('notification inbox page reader returned an invalid result');
      }
      if (read.status !== 'available') {
        return {
          status: read.status,
          reason: read.reason ?? null,
          pageCursorAtStart,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        };
      }
      const publicItems = Array.isArray(read.page?.publicItems)
        ? deduplicateInboxItems(read.page.publicItems) : null;
      if (!publicItems) {
        throw new TypeError('notification inbox page snapshot did not provide private-message-free public items');
      }
      return {
        status: 'available',
        publicItems,
        pageCursorAtStart,
        nextCursor: read.page.nextCursor ?? null,
        hasMore: read.page.hasMore === true,
        subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
      };
    }
  );

  if (!pageOutcome || typeof pageOutcome !== 'object' ||
      typeof pageOutcome.status !== 'string' || !pageOutcome.subrequestBudgetSnapshot ||
      !Object.hasOwn(pageOutcome, 'pageCursorAtStart')) {
    throw new TypeError('durable notification inbox page step returned an invalid checkpoint');
  }
  const pageCursorAtStart = pageOutcome.pageCursorAtStart;
  const holdPageCursor = (status, reason) => {
    const heldEnvelope = advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'notification-page',
      workUnit: null,
      completedWorkUnit: true,
      cursor: { notificationPageCursor: pageCursorAtStart },
      subrequestBudgetSnapshot: pageOutcome.subrequestBudgetSnapshot
    });
    return Object.freeze({
      status,
      reason: reason ?? null,
      envelope: heldEnvelope,
      processedItems: 0
    });
  };
  if (pageOutcome.status !== 'available') {
    return holdPageCursor(pageOutcome.status, pageOutcome.reason);
  }
  if (!Array.isArray(pageOutcome.publicItems) || pageOutcome.publicItems.length > readLimit) {
    return holdPageCursor('page-overflow', 'inbox-page-exceeded-requested-work-unit-limit');
  }
  if (pageOutcome.hasMore &&
      (!pageOutcome.nextCursor || pageOutcome.nextCursor === pageCursorAtStart)) {
    return holdPageCursor('cursor-unavailable', 'next-inbox-page-cursor-unavailable');
  }

  const items = pageOutcome.publicItems;
  const pagePostIds = [...new Set(items.map(notificationPostId).filter(Boolean))];
  const eventIds = items.map(eventId);
  if (new Set(eventIds).size !== eventIds.length) {
    throw new TypeError('notification inbox page contains duplicate public event IDs');
  }
  const cursorState = {
    notificationPageCursor: pageCursorAtStart,
    nextNotificationPageCursor: pageOutcome.nextCursor,
    notificationPageHasMore: pageOutcome.hasMore
  };
  const commitUnit = {
    kind: 'notification-page',
    recordId: 'commit:' + inboxPageWorkUnitId(pageCursorAtStart)
  };
  const firstUnit = items.length
    ? { kind: 'notification-item', recordId: eventIds[0] }
    : commitUnit;
  active = advanceHeartbeatWorkflowEnvelope(active, {
    phase: items.length ? 'notification-item' : 'notification-cursor-commit',
    workUnit: firstUnit,
    completedWorkUnit: true,
    cursor: cursorState,
    subrequestBudgetSnapshot: pageOutcome.subrequestBudgetSnapshot
  });

  let processedItems = 0;
  let pageFullyProcessed = true;
  for (let index = 0; index < items.length; index += 1) {
    if (active.workUnit?.kind !== 'notification-item' ||
        active.workUnit.recordId !== eventIds[index]) {
      throw new TypeError('notification Workflow active item does not match the page event order');
    }
    const itemOutcome = await runNotificationInboxItemStep({
      step,
      envelope: active,
      item: items[index],
      checkedAt: observedAt,
      env,
      runtimeFactory
    });
    if (itemOutcome.status === 'step-ceiling') {
      return Object.freeze({
        status: 'step-ceiling',
        envelope: itemOutcome.envelope,
        processedItems
      });
    }
    active = itemOutcome.envelope;
    if (itemOutcome.itemResult?.category === 'unclassified') pageFullyProcessed = false;
    processedItems += 1;
    const nextUnit = items[index + 1]
      ? { kind: 'notification-item', recordId: eventIds[index + 1] }
      : commitUnit;
    active = createHeartbeatWorkflowEnvelope({
      ...active,
      phase: index + 1 < items.length ? 'notification-item' : 'notification-cursor-commit',
      workUnit: nextUnit,
      cursor: { ...cursorState, itemIndex: index + 1 }
    });
  }

  if (active.workUnit?.kind !== 'notification-page' ||
      active.workUnit.recordId !== commitUnit.recordId) {
    throw new TypeError('notification Workflow page cursor commit is not the active work unit');
  }
  const pageCommit = Object.freeze({
    pageCursorAtStart,
    nextCursor: pageOutcome.nextCursor,
    hasMore: pageOutcome.hasMore,
    pageFullyProcessed
  });
  const pendingEnvelope = createHeartbeatWorkflowEnvelope({
    ...active,
    phase: 'notification-page',
    workUnit: null,
    cursor: {
      ...cursorState,
      itemIndex: items.length,
      notificationPageFullyProcessed: pageFullyProcessed
    }
  });
  if (deferCursorCommit) {
    return Object.freeze({
      status: 'pending-cursor-commit',
      envelope: pendingEnvelope,
      processedItems,
      pagePostIds: Object.freeze(pagePostIds),
      pageCommit
    });
  }

  const commitOutcome = await runNotificationInboxPageCursorCommitStep({
    step,
    envelope: pendingEnvelope,
    pageCommit,
    env,
    runtimeFactory
  });
  return Object.freeze({
    status: commitOutcome.status === 'committed' ? 'completed' : commitOutcome.status,
    reason: commitOutcome.reason ?? null,
    envelope: commitOutcome.envelope,
    processedItems,
    pagePostIds: Object.freeze(pagePostIds),
    pageCommit,
    persistedPageCursor: commitOutcome.persistedPageCursor ?? null,
    hasMore: pageOutcome.hasMore,
    cursorCommit: commitOutcome.cursorCommit ?? null
  });
}
