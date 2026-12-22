import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  advanceHeartbeatWorkflowEnvelope,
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
import {
  runPublicActionPreparationStep,
  runPublicActionSubmissionStep,
  runPublicActionReadbackStep,
  runPublicActionHeartbeatCompletionStep
} from './public-action-workflow-coordinator.js';

/**
 * Translate completed durable inbox work into the narrow availability signal
 * used by the legacy public-action selector. A successful page read is
 * authoritative; when it failed, only a persisted reply job/backlog may
 * override the failure and allow a notification reply to proceed.
 */
export function createWorkflowNotificationSyncSummary({
  notificationOutcome,
  postQueueOutcome,
  replyOutcome
} = {}) {
  const available = notificationOutcome?.status === 'pending-cursor-commit';
  const durableBacklogAvailable =
    (typeof replyOutcome?.jobId === 'string' && replyOutcome.jobId.trim().length > 0) ||
    (Number.isInteger(postQueueOutcome?.replyWorkPendingCount) &&
      postQueueOutcome.replyWorkPendingCount > 0);
  return Object.freeze({ available, durableBacklogAvailable });
}

function validateWorkflowPayload(event) {
  const schedule = event?.schedule;
  let payload = event?.payload;
  if (schedule !== null && typeof schedule === 'object' && !Array.isArray(schedule)) {
    if (schedule.cron !== '15,45 * * * *') {
      throw new TypeError('research Workflow schedule does not match the approved natural Cron');
    }
    const rawScheduledTime = schedule.scheduledTime;
    const timestamp = typeof rawScheduledTime === 'number'
      ? rawScheduledTime
      : typeof rawScheduledTime === 'string' ? Date.parse(rawScheduledTime) : Number.NaN;
    if (!Number.isFinite(timestamp)) {
      throw new TypeError('research Workflow scheduled time must be a valid timestamp');
    }
    const scheduledDate = new Date(timestamp);
    const scheduledMinute = scheduledDate.getUTCMinutes();
    if (![15, 45].includes(scheduledMinute)) {
      throw new TypeError('research Workflow scheduled time is outside the approved :15/:45 slots');
    }
    // Cloudflare may deliver a scheduled event several seconds after its Cron
    // minute. Normalize to the UTC minute slot so a delayed delivery still
    // maps to the same logical heartbeat ID and replay scope.
    const slotDate = new Date(Date.UTC(
      scheduledDate.getUTCFullYear(),
      scheduledDate.getUTCMonth(),
      scheduledDate.getUTCDate(),
      scheduledDate.getUTCHours(),
      scheduledMinute,
      0,
      0
    ));
    const scheduledAt = slotDate.toISOString();
    const heartbeatId = 'rusty-cron-' + scheduledAt.replace(/[-:.TZ]/gu, '');
    return Object.freeze({
      heartbeatId,
      scopeId: heartbeatId,
      scheduledAt,
      workProfile: scheduledDate.getUTCMinutes() === 15 ? 'a' : 'b'
    });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('research Workflow payload or scheduled event is required');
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

  const payload = validateWorkflowPayload(event);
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
      return {
        envelope: createHeartbeatWorkflowEnvelope({
          heartbeatId: payload.heartbeatId,
          scopeId: payload.scopeId,
          scheduledAt: payload.scheduledAt,
          workProfile: payload.workProfile,
          phase: 'preflight',
          stepCount: 1,
          subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
        }),
        publicActionWorkflowAvailable: typeof runtime.repository?.getHeartbeatState === 'function' &&
          typeof runtime.repository?.listPendingPublicActionSubmissions === 'function' &&
          typeof runtime.repository?.listDueJobs === 'function' &&
          typeof runtime.repository?.getJob === 'function' &&
          typeof runtime.repository?.getPublicActionIntent === 'function' &&
          typeof runtime.repository?.getPublicActionSubmission === 'function' &&
          typeof runtime.repository?.updateJob === 'function' &&
          typeof runtime.ports?.storage?.beginPublicActionSubmission === 'function' &&
          typeof runtime.ports?.storage?.savePublicActionSubmissionReceipt === 'function' &&
          typeof runtime.ports?.storage?.getPublicOutcome === 'function' &&
          typeof runtime.ports?.storage?.recordOutcome === 'function' &&
          typeof runtime.ports?.storage?.settleUsage === 'function' &&
          typeof runtime.ports?.storage?.savePublicActionPreparation === 'function' &&
          typeof runtime.ports?.storage?.getPendingUsageReservationForJob === 'function' &&
          typeof runtime.ports?.storage?.markUsageUncertain === 'function'
      };
    }
  );

  // Older durable instances may replay the original bare envelope output.
  // Their original initialise step was not included in stepCount, so count it
  // once when upgrading that persisted envelope before any further step runs.
  const persistedInitialEnvelope = initial?.envelope ?? initial;
  const initialEnvelope = persistedInitialEnvelope?.stepCount === 0
    ? advanceHeartbeatWorkflowEnvelope(persistedInitialEnvelope, {
        subrequestBudgetSnapshot: persistedInitialEnvelope.subrequestBudgetSnapshot
      })
    : persistedInitialEnvelope;
  const publicActionWorkflowAvailable = initial?.publicActionWorkflowAvailable === true;
  const envelope = validateHeartbeatWorkflowEnvelope(initialEnvelope, {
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

  let workflowEnvelope = pageCursorOutcome.envelope;
  let publicActionOutcome = null;
  let publicReadbackOutcome = null;
  let heartbeatCompletionOutcome = null;

  // Leave enough durable steps for a public submission, its separate GET-only
  // readback, at least one research unit, and heartbeat completion. When the
  // notification lane has consumed that allowance, defer public work safely.
  if (workflowEnvelope.stepCount >= 44) {
    return Object.freeze({
      status: 'step-ceiling',
      notificationStatus: pageCursorOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      notificationReplyStatus: replyOutcome.status,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      notificationPageCursorStatus: pageCursorOutcome.status,
      publicActionStatus: 'deferred-step-ceiling',
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
      envelope: workflowEnvelope
    });
  }

  if (publicActionWorkflowAvailable && workflowEnvelope.stepCount <= 40) {
    publicActionOutcome = await runPublicActionPreparationStep({
      step,
      envelope: workflowEnvelope,
      env,
      notificationSyncSummary: createWorkflowNotificationSyncSummary({
        notificationOutcome,
        postQueueOutcome,
        replyOutcome
      }),
      runtimeFactory
    });
    workflowEnvelope = publicActionOutcome.envelope;

    if (workflowEnvelope.phase === 'public-submit') {
      publicActionOutcome = await runPublicActionSubmissionStep({
        step,
        envelope: workflowEnvelope,
        env,
        pendingHeartbeatCompletion: publicActionOutcome.pendingHeartbeatCompletion ?? null,
        runtimeFactory
      });
      workflowEnvelope = publicActionOutcome.envelope;
    }

    if ([
      'skipped',
      'readback-recovery-lease-unavailable',
      'submission-lease-unavailable',
      'safe-work-pending'
    ].includes(publicActionOutcome.status)) {
      return Object.freeze({
        status: publicActionOutcome.status,
        notificationStatus: pageCursorOutcome.status,
        postQueueStatus: postQueueOutcome.status,
        postQueuePostsProcessed: postQueueOutcome.postsProcessed,
        notificationReplyStatus: replyOutcome.status,
        notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
        notificationPageCursorStatus: pageCursorOutcome.status,
        publicActionStatus: publicActionOutcome.status,
        publicActionJobId: publicActionOutcome.job?.id ?? null,
        heartbeatId: payload.heartbeatId,
        workProfile: payload.workProfile,
        executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
        envelope: workflowEnvelope
      });
    }

    if (workflowEnvelope.phase === 'public-readback') {
      publicReadbackOutcome = await runPublicActionReadbackStep({
        step,
        envelope: workflowEnvelope,
        env,
        heartbeatState: publicActionOutcome.heartbeatState ?? null,
        pendingHeartbeatCompletion: publicActionOutcome.pendingHeartbeatCompletion ?? null,
        runtimeFactory
      });
      workflowEnvelope = publicReadbackOutcome.envelope;
      if (publicReadbackOutcome.status === 'readback-recovery-lease-unavailable') {
        return Object.freeze({
          status: publicReadbackOutcome.status,
          notificationStatus: pageCursorOutcome.status,
          postQueueStatus: postQueueOutcome.status,
          postQueuePostsProcessed: postQueueOutcome.postsProcessed,
          notificationReplyStatus: replyOutcome.status,
          notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
          notificationPageCursorStatus: pageCursorOutcome.status,
          publicActionStatus: publicActionOutcome.status,
          publicActionReadbackStatus: publicReadbackOutcome.status,
          heartbeatId: payload.heartbeatId,
          workProfile: payload.workProfile,
          executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
          envelope: workflowEnvelope
        });
      }
    }
  }

  const researchStepsAvailable = 45 - workflowEnvelope.stepCount;
  if (researchStepsAvailable <= 1) {
    return Object.freeze({
      status: 'step-ceiling',
      notificationStatus: pageCursorOutcome.status,
      postQueueStatus: postQueueOutcome.status,
      postQueuePostsProcessed: postQueueOutcome.postsProcessed,
      notificationReplyStatus: replyOutcome.status,
      notificationReplyAcknowledgementStatus: replyAcknowledgementOutcome.status,
      notificationPageCursorStatus: pageCursorOutcome.status,
      publicActionStatus: publicActionOutcome?.status ?? 'deferred-step-ceiling',
      publicActionReadbackStatus: publicReadbackOutcome?.status ?? 'not-required',
      heartbeatId: payload.heartbeatId,
      workProfile: payload.workProfile,
      executedSteps: workflowEnvelope.stepCount - envelope.stepCount,
      envelope: workflowEnvelope
    });
  }

  const outcome = await runResearchWorkflowLoop({
    step,
    envelope: workflowEnvelope,
    env,
    now: payload.scheduledAt,
    runtimeFactory,
    maxSteps: researchStepsAvailable - 1
  });

  const pendingHeartbeatCompletion = publicReadbackOutcome?.pendingHeartbeatCompletion ??
    publicActionOutcome?.pendingHeartbeatCompletion ?? null;
  if (pendingHeartbeatCompletion) {
    heartbeatCompletionOutcome = await runPublicActionHeartbeatCompletionStep({
      step,
      envelope: outcome.envelope,
      env,
      heartbeatState: publicReadbackOutcome?.heartbeatState ??
        publicActionOutcome?.heartbeatState ?? null,
      pendingHeartbeatCompletion,
      runtimeFactory
    });
  }
  const finalEnvelope = heartbeatCompletionOutcome?.envelope ?? outcome.envelope;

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
    publicActionStatus: publicActionOutcome?.status ?? 'not-run',
    publicActionJobId: publicActionOutcome?.job?.id ?? null,
    publicActionWrites: publicActionOutcome?.publicWrites ?? 0,
    publicActionReadbackStatus: publicReadbackOutcome?.status ?? 'not-required',
    heartbeatCompletionStatus: heartbeatCompletionOutcome?.status ?? 'not-pending',
    homeActivityStatus: 'deferred',
    homeActivityPostsAvailable: 0,
    heartbeatId: payload.heartbeatId,
    workProfile: payload.workProfile,
    executedSteps: finalEnvelope.stepCount - envelope.stepCount,
    envelope: finalEnvelope
  });
}
