import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepOptions,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';
import { runResearchWorkflowLoop } from './research-workflow-coordinator.js';
import {
  runNotificationInboxPageWorkflow,
  runNotificationInboxPageCursorCommitStep,
  runNotificationPostSelectionWorkflow,
  runNotificationReplyAcknowledgementStep,
  runNotificationReplySelectionStep,
  runNotificationReplyDraftStep
} from './notification-workflow-coordinator.js';

function validateWorkflowPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('research Workflow payload must be an object');
  }
  const { heartbeatId, scheduledAt, workProfile } = payload;
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim() ||
      heartbeatId.length > 120 || /[\u0000-\u001f]/u.test(heartbeatId)) {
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
 * Run one bounded notification-inbox page followed by research as a durable Workflow instance.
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
  // The release decision defers supplementary /home reads while the
  // primary inbox is being drained. This Workflow uses only the saved inbox,
  // current page IDs and durable comment retry markers for post selection.
  const notificationOutcome = await runNotificationInboxPageWorkflow({
    step,
    envelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory,
    pageLimit: 10,
    deferCursorCommit: true
  });

  // An unfinished notification unit (for example, an unclassified event whose
  // page cursor must remain open) is never handed to the research coordinator.
  if (notificationOutcome.envelope.workUnit !== null) {
    return Object.freeze({
      status: notificationOutcome.status,
      notificationStatus: notificationOutcome.status,
      homeActivityStatus: 'deferred',
      homeActivityPostsAvailable: 0,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: notificationOutcome.envelope.stepCount - envelope.stepCount,
      envelope: notificationOutcome.envelope
    });
  }

  const postQueueOutcome = await runNotificationPostSelectionWorkflow({
    step,
    envelope: notificationOutcome.envelope,
    env,
    now: payload.scheduledAt,
    homeActivityRows: [],
    currentPagePostIds: notificationOutcome.pagePostIds ?? [],
    runtimeFactory
  });

  // A held comment, failed cursor commit or exhausted step allowance keeps
  // research behind the unfinished notification work for the next wake.
  if (postQueueOutcome.envelope.workUnit !== null ||
      !['complete', 'reply-work-pending'].includes(postQueueOutcome.status)) {
    return Object.freeze({
      status: postQueueOutcome.status,
      notificationStatus: notificationOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      homeActivityStatus: 'deferred',
      homeActivityPostsAvailable: 0,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: postQueueOutcome.envelope.stepCount - envelope.stepCount,
      envelope: postQueueOutcome.envelope
    });
  }

  const replyAcknowledgementOutcome = await runNotificationReplyAcknowledgementStep({
    step,
    envelope: postQueueOutcome.envelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory
  });
  if (replyAcknowledgementOutcome.status === 'step-ceiling') {
    return Object.freeze({
      status: replyAcknowledgementOutcome.status,
      notificationStatus: notificationOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      homeActivityStatus: 'deferred',
      homeActivityPostsAvailable: 0,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: replyAcknowledgementOutcome.envelope.stepCount - envelope.stepCount,
      envelope: replyAcknowledgementOutcome.envelope
    });
  }

  const replySelectionOutcome = await runNotificationReplySelectionStep({
    step,
    envelope: replyAcknowledgementOutcome.envelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory
  });
  if (replySelectionOutcome.status === 'step-ceiling' ||
      (replySelectionOutcome.status !== 'available' &&
       replySelectionOutcome.envelope.workUnit !== null)) {
    return Object.freeze({
      status: replySelectionOutcome.status,
      notificationStatus: notificationOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      notificationReplyStatus: replySelectionOutcome.status,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      homeActivityStatus: 'deferred',
      homeActivityPostsAvailable: 0,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: replySelectionOutcome.envelope.stepCount - envelope.stepCount,
      envelope: replySelectionOutcome.envelope
    });
  }

  let replyOutcome = replySelectionOutcome;
  if (replySelectionOutcome.status === 'available') {
    replyOutcome = await runNotificationReplyDraftStep({
      step,
      envelope: replySelectionOutcome.envelope,
      env,
      now: payload.scheduledAt,
      runtimeFactory
    });
    if (replyOutcome.envelope.workUnit !== null ||
        replyOutcome.status === 'step-ceiling') {
      return Object.freeze({
        status: replyOutcome.status,
        notificationStatus: notificationOutcome.status,
        postQueueStatus: postQueueOutcome.status,
        postQueuePostsProcessed: postQueueOutcome.postsProcessed,
        notificationReplyStatus: replyOutcome.status,
        notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
        notificationReplyJobId: replyOutcome.jobId ?? null,
        notificationReplyDraftAttempts: replyOutcome.draftAttempts ?? 0,
        notificationReplyDraftAccepted: replyOutcome.draftAccepted ?? 0,
        homeActivityStatus: 'deferred',
        homeActivityPostsAvailable: 0,
        heartbeatId: payload.heartbeatId,
        workProfile: payload.workProfile,
        executedSteps: replyOutcome.envelope.stepCount - envelope.stepCount,
        envelope: replyOutcome.envelope
      });
    }
  }

  const postWorkRemains = postQueueOutcome.status === 'more-pending' ||
    postQueueOutcome.hasMore === true ||
    (Number.isInteger(postQueueOutcome.remainingCount) && postQueueOutcome.remainingCount > 0);
  const replyWorkRemains = replySelectionOutcome.status === 'available' &&
    (!Number.isInteger(replySelectionOutcome.selectedCount) ||
      replySelectionOutcome.selectedCount > 1);
  const pageCursorOutcome = notificationOutcome.pageCommit &&
      !postWorkRemains && !replyWorkRemains
    ? await runNotificationInboxPageCursorCommitStep({
        step,
        envelope: replyOutcome.envelope,
        pageCommit: notificationOutcome.pageCommit,
        env,
        runtimeFactory
      })
    : Object.freeze({
        status: notificationOutcome.pageCommit ? 'held' : 'skipped',
        reason: postWorkRemains
          ? 'notification-post-work-remains'
          : replyWorkRemains ? 'notification-reply-work-remains' : null,
        envelope: replyOutcome.envelope,
        persistedPageCursor: null
      });

  if (pageCursorOutcome.envelope.workUnit !== null ||
      pageCursorOutcome.status === 'step-ceiling' ||
      pageCursorOutcome.status === 'failed') {
    return Object.freeze({
      status: pageCursorOutcome.status,
      notificationStatus: pageCursorOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      replyWorkPendingCount: postQueueOutcome.replyWorkPendingCount ?? 0,
      notificationReplyStatus: replyOutcome.status,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      notificationReplyJobId: replyOutcome.jobId ?? null,
      notificationReplyDraftAttempts: replyOutcome.draftAttempts ?? 0,
      notificationReplyDraftAccepted: replyOutcome.draftAccepted ?? 0,
      homeActivityStatus: 'deferred',
      homeActivityPostsAvailable: 0,
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: pageCursorOutcome.envelope.stepCount - envelope.stepCount,
      envelope: pageCursorOutcome.envelope
    });
  }

  const outcome = await runResearchWorkflowLoop({
    step,
    envelope: pageCursorOutcome.envelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory
  });

  return Object.freeze({
    status: outcome.status,
    notificationStatus: pageCursorOutcome.status === 'skipped'
      ? notificationOutcome.status : pageCursorOutcome.status,
    postQueueStatus: postQueueOutcome.status,
    postQueuePostsProcessed: postQueueOutcome.postsProcessed,
    replyWorkPendingCount: postQueueOutcome.replyWorkPendingCount ?? 0,
    notificationReplyStatus: replyOutcome.status,
    notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
    notificationReplyJobId: replyOutcome.jobId ?? null,
    notificationReplyDraftAttempts: replyOutcome.draftAttempts ?? 0,
    notificationReplyDraftAccepted: replyOutcome.draftAccepted ?? 0,
    notificationPageCursorStatus: pageCursorOutcome.status,
    homeActivityStatus: 'deferred',
    homeActivityPostsAvailable: 0,
    heartbeatId: payload.heartbeatId,
    workProfile: payload.workProfile,
    executedSteps: pageCursorOutcome.envelope.stepCount - envelope.stepCount + outcome.executedSteps,
    envelope: outcome.envelope
  });
}
