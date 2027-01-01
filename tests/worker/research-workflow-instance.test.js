import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectHeartbeatReportJobIds,
  collectResearchJobIdsFromOutcomes,
  createWorkflowNotificationSyncSummary,
  createWorkflowPublicActionEvidence,
  createWorkflowPublicActionEvent,
  createWorkflowPublicActionRecoveryEvidence,
  derivePublicActionWorkflowStatuses,
  isReadbackRecoveryContinuationEligible,
  runResearchWorkflowInstance,
  shouldRunAdditionalCommentContinuation,
  workflowHeartbeatReportStatus
} from '../../src/worker/research-workflow-instance.js';
import { advanceHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';
import { createD1UsageMeter } from '../../src/persistence/d1-usage-meter.js';
import { createInitialD1DailyGovernorState } from '../../src/persistence/d1-daily-governor.js';
import { createMeteredD1GovernorDatabase } from '../../src/worker/research-workflow-instance.js';

const scheduledAt = '2026-12-21T20:45:00.000Z';
const heartbeatId = 'rusty-online-20261221204500000';

function budgetSnapshot(scopeId, workProfile = 'b') {
  const profile = workProfile === 'b'
    ? { 'research-optional': 1, 'research-discovery': 7 }
    : { 'research-optional': 4, 'research-discovery': 4 };
  const limits = {
    'core-reads': 5,
    notifications: 10,
    ...profile,
    'research-thread-reads': 3,
    'public-actions': 8,
    'authoritative-readback': 7,
    'readback-recovery': 8
  };
  return {
    version: 1,
    scopeId,
    workProfile,
    lanes: Object.fromEntries(Object.entries(limits).map(([name, limit]) => [
      name, { name, limit, used: 0, remaining: limit }
    ]))
  };
}


function createHeartbeatReportRepository() {
  const events = [];
  const reports = [];
  return {
    events,
    reports,
    async recordHeartbeatEvent(event) {
      const existing = events.find(item => item.id === event.id);
      if (existing) {
        assert.deepEqual(existing, event);
        return { saved: true, duplicate: true, event: structuredClone(existing) };
      }
      events.push(structuredClone(event));
      return { saved: true, duplicate: false, event: structuredClone(event) };
    },
    async listHeartbeatEvents(id) {
      return events.filter(event => event.heartbeatId === id).map(event => structuredClone(event));
    },
    async saveHeartbeatReport(report) {
      const index = reports.findIndex(item => item.heartbeatId === report.heartbeatId);
      if (index < 0) reports.push(structuredClone(report));
      else reports[index] = structuredClone(report);
      return { saved: true, report: structuredClone(report) };
    },
    async getHeartbeatState() { return null; },
    async getBudgetSnapshots() { return {}; },
    async getAiUsageReport() { return null; },
    async getCommunityActionBudgetSnapshot() { return null; }
  };
}

function durableStepStore() {
  const results = new Map();
  const calls = [];
  return {
    calls,
    async do(name, options, callback) {
      calls.push({ name, options });
      if (results.has(name)) return structuredClone(results.get(name));
      const value = await callback();
      results.set(name, structuredClone(value));
      return value;
    }
  };
}

function createSubmittedContinuationOutcome({
  envelope, actionId, jobKind, writtenAt, completion, activeRun, profileCheckSummary
}) {
  const activeActionEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
    phase: 'public-write',
    workUnit: { kind: 'public-action', recordId: actionId },
    subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
  });
  const publicActionsLane = activeActionEnvelope.subrequestBudgetSnapshot.lanes['public-actions'];
  const snapshotAfterWrite = {
    ...activeActionEnvelope.subrequestBudgetSnapshot,
    lanes: {
      ...activeActionEnvelope.subrequestBudgetSnapshot.lanes,
      'public-actions': {
        ...publicActionsLane,
        used: publicActionsLane.used + 1,
        remaining: publicActionsLane.remaining - 1
      }
    }
  };
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(activeActionEnvelope, {
    phase: 'public-readback',
    workUnit: { kind: 'public-readback', recordId: actionId },
    completedWorkUnit: true,
    publicWrites: activeActionEnvelope.publicWrites + 1,
    lastPublicWriteAt: writtenAt,
    subrequestBudgetSnapshot: snapshotAfterWrite
  });
  return {
    status: 'submitted',
    job: { id: actionId, kind: jobKind, state: 'completed' },
    actionId,
    readbackOnlyRecovery: false,
    publicWrites: 1,
    pendingHeartbeatCompletion: completion,
    heartbeatState: { activeRun, lastPublicWriteAt: writtenAt },
    profileCheckSummary,
    envelope: nextEnvelope
  };
}

function runtimeFactoryCalls({ discoveryDue = false, candidateWorkUnit = null, incompleteResearch = false, deferredRssFeedId = null, deferredDiscoveryScanId = null, includePostScheduling = false, now = scheduledAt, researchMetrics = null, inboxReadError = null } = {}) {
  const calls = [];
  calls.inboxLimits = [];
  calls.postQueueLimits = [];
  calls.events = [];
  calls.researchUnits = [];
  const repository = {
    ...createHeartbeatReportRepository(),
    async getNextJoinedConversationWorkUnit() { return null; },
    async getNextDiscussionCandidateWorkUnit() { return candidateWorkUnit; },
    async getResearchRecord(id) {
      return deferredRssFeedId && id === 'feed-scan-cursor:b'
        ? { id, kind: 'feed-scan-cursor', status: 'active', nextFeedId: deferredRssFeedId }
        : null;
    },
    async listResearchRecords({ kind } = {}) {
      return deferredRssFeedId && kind === 'feed-scan-cursor'
        ? [{ id: 'feed-scan-cursor:b', kind: 'feed-scan-cursor', status: 'active', nextFeedId: deferredRssFeedId }]
        : [];
    },
    async getSchedule(key) {
      if (key === 'discussions' && discoveryDue) return '2026-12-21T20:00:00.000Z';
      if (key === 'feeds:b' && deferredRssFeedId) return '2026-12-21T20:00:00.000Z';
      return '2026-12-22T00:00:00.000Z';
    }
  };
  const postSlots = [];
  const postJobs = new Map();
  if (includePostScheduling) {
    Object.assign(repository, {
      async listPostSlots(localDate) {
        return postSlots.filter(slot => slot.localDate === localDate).map(slot => structuredClone(slot));
      },
      async upsertPostSlot(slot) {
        const existing = postSlots.find(item => item.key === slot.key);
        if (existing) return structuredClone(existing);
        postSlots.push(structuredClone(slot));
        return structuredClone(slot);
      },
      async listJobsByIds(ids) {
        return ids.map(id => postJobs.get(id)).filter(Boolean).map(job => structuredClone(job));
      },
      async getJob(id) { return postJobs.has(id) ? structuredClone(postJobs.get(id)) : null; },
      async saveJob(job) { postJobs.set(job.id, structuredClone(job)); return structuredClone(job); },
      async getPublicActionIntent() { return null; },
      async listRecoverableHeldJobs() { return []; }
    });
  }
  const factory = (_env, options) => {
    calls.push(options);
    let currentSnapshot = options.subrequestBudgetSnapshot ??
      budgetSnapshot(options.budgetScopeId, options.workProfile);
    return {
      repository,
      researchRepository: repository,
      getSubrequestBudgetSnapshot() {
        return currentSnapshot;
      },
      ports: {
        clock: { now: () => now },
        storage: {},
        notifications: {
          async getInboxPageCursorWorkUnit() { return null; },
          async readInboxPageWorkUnit({ limit }) {
            calls.events.push('notification-inbox');
            calls.inboxLimits.push(limit);
            const lane = currentSnapshot.lanes.notifications;
            currentSnapshot = {
              ...currentSnapshot,
              lanes: {
                ...currentSnapshot.lanes,
                notifications: {
                  ...lane,
                  used: lane.used + 1,
                  remaining: lane.remaining - 1
                }
              }
            };
            if (inboxReadError) {
              return {
                status: 'failed',
                reason: 'notification-inbox-read-failed',
                error: inboxReadError
              };
            }
            return {
              status: 'available',
              page: { publicItems: [], nextCursor: null, hasMore: false }
            };
          },
          async commitInboxPageWorkUnit() {
            return { status: 'committed', pageCursorHasMore: false };
          },
          async selectPostQueueWorkUnit({ limit }) {
            calls.postQueueLimits.push(limit);
            return {
              status: 'available',
              posts: [],
              hasMore: false,
              remainingCount: 0,
              nextScanCursor: null
            };
          },
          async selectReplyAcknowledgementWorkUnit() { return { status: 'empty' }; },
          async acknowledgeReplyWorkUnit() { throw new Error('no acknowledgement should be selected'); },
          async selectReplyWorkUnit() {
            return { status: 'empty', selectedCount: 0 };
          }
        },
        research: {
          async runCycle({ workUnit }) {
            calls.events.push('research-' + workUnit.kind);
            calls.researchUnits.push(workUnit.kind);
            return {
              workUnit: {
                ...workUnit,
                completed: !incompleteResearch,
                ...(deferredRssFeedId && workUnit.kind === 'rss-feed'
                  ? { deferredRssFeedId: workUnit.recordId.slice(workUnit.recordId.indexOf(':') + 1) }
                  : {}),
                ...(deferredDiscoveryScanId && workUnit.kind === 'discussion-source'
                  ? { completed: true, deferredDiscoveryScanId }
                  : {})
              },
              subrequestBudgetSnapshot: currentSnapshot,
              ...(researchMetrics && typeof researchMetrics === 'object' ? researchMetrics : {})
            };
          }
        }
      }
    };
  };
  return { calls, factory, repository, postSlots, postJobs };
}


test('a new public submission remains pending until authoritative rendered readback', () => {
  const statuses = derivePublicActionWorkflowStatuses({
    status: 'submitted',
    actionId: 'action-pending',
    publicWrites: 1,
    job: { id: 'action-pending', kind: 'ordinary-comment', state: 'running' }
  }, null);
  assert.deepEqual(statuses, {
    publicActionStatus: 'submitted',
    publicActionReadbackStatus: 'readback-pending'
  });
  const evidence = createWorkflowPublicActionEvidence({
    status: 'submitted',
    actionId: 'action-pending',
    publicWrites: 1,
    job: { id: 'action-pending', kind: 'ordinary-comment', state: 'running' }
  }, null, statuses);
  assert.equal(evidence.publicReadbackStatus, 'readback-pending');
  const event = createWorkflowPublicActionEvent({
    heartbeatId,
    at: scheduledAt,
    evidence
  });
  assert.equal(event.type, 'public-action-held');
  assert.equal(event.details.publicReadbackStatus, 'readback-pending');
  assert.equal(event.details.publicVerificationStatus, 'unknown');
});

test('a same-wake POST remains an attempt when its following GET-only readback is marked recovery', () => {
  const actionId = 'notification-reply:same-wake-post';
  const submission = {
    status: 'submitted',
    actionId,
    publicWrites: 1,
    submissionStartedAt: '2026-12-25T00:16:23.076Z',
    transportOutcome: 'accepted',
    job: { id: actionId, kind: 'notification-reply', state: 'deferred' }
  };
  const readback = {
    status: 'processed',
    actionId,
    readbackOnlyRecovery: true,
    job: { id: actionId, kind: 'notification-reply', state: 'deferred' },
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: {
      available: true, visible: true, remoteId: 'remote-same-wake',
      verificationStatus: 'pending', renderedVerificationStatus: 'unknown',
      renderedBadgeEvidence: { source: 'public-post-page-html', found: false, verified: false },
      readbackSource: 'anonymous-public-thread-comments', threadListed: true,
      readbackAt: '2026-12-25T00:16:29.272Z'
    },
    resolution: { state: 'uncertain', retryable: false }
  };
  const statuses = derivePublicActionWorkflowStatuses(submission, readback);
  const evidence = createWorkflowPublicActionEvidence(submission, readback, statuses);
  assert.equal(evidence.attempted, true);
  assert.equal(evidence.publicWrites, 1);
  assert.equal(evidence.readbackOnlyRecovery, false);
  const event = createWorkflowPublicActionEvent({ heartbeatId, at: '2026-12-25T00:15:00.000Z', evidence });
  assert.equal(event.type, 'public-action-confirmed');
  assert.equal(event.details.attempted, true);
  assert.equal(event.details.readbackOnlyRecovery, false);
  assert.equal(event.details.publicReadbackVisible, true);
  assert.equal(event.details.publicVerificationStatus, 'unverified');
});

test('a prior-wake public action remains readback-only and consumes no new attempt', () => {
  const actionId = 'notification-reply:prior-wake-post';
  const submission = {
    status: 'submitted',
    actionId,
    publicWrites: 0,
    readbackOnlyRecovery: true,
    transportOutcome: 'accepted',
    job: { id: actionId, kind: 'notification-reply', state: 'deferred' }
  };
  const readback = {
    status: 'processed',
    actionId,
    readbackOnlyRecovery: true,
    job: { id: actionId, kind: 'notification-reply', state: 'deferred' },
    publicReadback: 'visible-unverified',
    publicReadbackEvidence: {
      available: true, visible: true, remoteId: 'remote-prior-wake',
      verificationStatus: 'pending', renderedVerificationStatus: 'unknown',
      renderedBadgeEvidence: { source: 'public-post-page-html', found: false, verified: false },
      readbackSource: 'anonymous-public-thread-comments', threadListed: true,
      readbackAt: '2026-12-25T00:16:29.272Z'
    },
    resolution: { state: 'uncertain', retryable: false }
  };
  const statuses = derivePublicActionWorkflowStatuses(submission, readback);
  const evidence = createWorkflowPublicActionEvidence(submission, readback, statuses);
  assert.equal(evidence.attempted, false);
  assert.equal(evidence.publicWrites, 0);
  assert.equal(evidence.readbackOnlyRecovery, true);
  const event = createWorkflowPublicActionEvent({ heartbeatId, at: scheduledAt, evidence });
  assert.equal(event.type, 'public-action-readback-updated');
  assert.equal(event.details.attempted, false);
  assert.equal(event.details.readbackOnlyRecovery, true);
});

test('a submitted post records its required verification even before challenge metadata is available', () => {
  const submission = {
    status: 'submitted',
    actionId: 'post-pending-verification',
    publicWrites: 1,
    job: { id: 'post-pending-verification', kind: 'post', state: 'running' }
  };
  const statuses = derivePublicActionWorkflowStatuses(submission, null);
  const evidence = createWorkflowPublicActionEvidence(submission, null, statuses);
  assert.equal(evidence.verificationRequired, true);
  assert.equal(evidence.publicVerificationStatus, 'unknown');
});

test('a verified public readback produces a per-action green badge evidence event', () => {
  const submission = {
    status: 'submitted',
    actionId: 'action-verified',
    publicWrites: 1,
    job: { id: 'action-verified', kind: 'ordinary-comment', state: 'running' }
  };
  const readback = {
    status: 'processed',
    actionId: 'action-verified',
    job: { id: 'action-verified', kind: 'ordinary-comment', state: 'completed' },
    resolution: { state: 'visible', retryable: false },
    publicReadback: 'visible',
    publicVerificationStatus: 'verified',
    publicReadbackEvidence: {
      available: true,
      visible: true,
      remoteId: 'comment-remote-1',
      threadListed: true,
      verificationStatus: 'verified',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: 'comment-remote-1',
        found: true, verified: true, evidence: 'green-verified-badge-confirmed'
      },
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      readbackAt: scheduledAt
    }
  };
  const statuses = derivePublicActionWorkflowStatuses(submission, readback);
  const evidence = createWorkflowPublicActionEvidence(submission, readback, statuses);
  const event = createWorkflowPublicActionEvent({ heartbeatId, at: scheduledAt, evidence });
  assert.equal(event.type, 'public-action-confirmed');
  assert.equal(event.details.publicVerificationStatus, 'verified');
  assert.equal(event.details.renderedBadgeEvidence.verified, true);
  assert.equal(event.details.renderedBadgeEvidence.commentId, 'comment-remote-1');
  assert.equal(event.details.remoteId, 'comment-remote-1');
  assert.equal(event.details.threadListed, true);
});

test('comment badge evidence must match the exact remote comment ID in normal and recovery events', () => {
  const submission = {
    status: 'submitted', actionId: 'action-mismatch', publicWrites: 1,
    job: { id: 'action-mismatch', kind: 'ordinary-comment', state: 'running' }
  };
  const readback = {
    status: 'processed', actionId: 'action-mismatch',
    job: { id: 'action-mismatch', kind: 'ordinary-comment', state: 'completed' },
    resolution: { state: 'visible' }, publicReadback: 'visible',
    publicVerificationStatus: 'verified',
    publicReadbackEvidence: {
      available: true, visible: true, remoteId: 'comment-expected', threadListed: true,
      verificationStatus: 'verified', renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: 'comment-other',
        found: true, verified: true
      }
    }
  };
  const statuses = derivePublicActionWorkflowStatuses(submission, readback);
  assert.equal(statuses.publicActionStatus, 'published');
  const evidence = createWorkflowPublicActionEvidence(submission, readback, statuses);
  assert.equal(evidence.publicVerificationStatus, 'unverified');
  assert.equal(evidence.publicReadbackVisible, true);
  assert.equal(evidence.renderedBadgeEvidence.commentId, 'comment-other');
  assert.equal(createWorkflowPublicActionEvent({ heartbeatId, at: scheduledAt, evidence }).type, 'public-action-confirmed');
  assert.equal(workflowHeartbeatReportStatus({
    status: 'complete',
    publicActionStatus: statuses.publicActionStatus,
    publicActionReadbackStatus: statuses.publicActionReadbackStatus,
    replyWorkPendingCount: 0
  }, { workUnit: null }, 'not-pending'), 'completed',
  'an exact public listing counts as published even when the badge for this exact comment is not confirmed');

  const recovery = createWorkflowPublicActionRecoveryEvidence([{
    jobId: 'recovery-mismatch', kind: 'thread-participation', jobState: 'completed',
    publicReadback: 'visible', publicVerificationStatus: 'verified',
    resolution: { state: 'visible' },
    publicReadbackEvidence: {
      visible: true, remoteId: 'reply-expected', threadListed: true, verificationStatus: 'verified',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: 'reply-other',
        found: true, verified: true
      }
    }
  }]);
  assert.equal(recovery[0].publicActionStatus, 'published');
  assert.equal(recovery[0].publicVerificationStatus, 'unverified');
  assert.equal(createWorkflowPublicActionEvent({ heartbeatId, at: scheduledAt, evidence: recovery[0] }).type, 'public-action-readback-updated');
});

test('community readback recovery results become per-action report evidence', () => {
  const items = createWorkflowPublicActionRecoveryEvidence([{
    jobId: 'thread-recovery-1',
    kind: 'thread-participation',
    jobState: 'completed',
    publicReadback: 'visible',
    publicVerificationStatus: 'verified',
    resolution: { state: 'visible' },
    publicReadbackEvidence: {
      visible: true,
      remoteId: 'reply-remote-1',
      threadListed: true,
      verificationStatus: 'verified',
      renderedVerificationStatus: 'verified',
      renderedBadgeEvidence: {
        source: 'public-post-page-html', commentId: 'reply-remote-1',
        found: true, verified: true, evidence: 'green-verified-badge-confirmed'
      },
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      readbackAt: scheduledAt
    }
  }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].actionId, 'thread-recovery-1');
  assert.equal(items[0].publicActionStatus, 'published');
  assert.equal(items[0].renderedBadgeEvidence.verified, true);
  const event = createWorkflowPublicActionEvent({ heartbeatId, at: scheduledAt, evidence: items[0] });
  assert.equal(event.type, 'public-action-readback-updated');
  assert.equal(event.details.readbackOnlyRecovery, true); // Recovery event records evidence without claiming a new submission.
  assert.equal(event.details.renderedBadgeEvidence.commentId, 'reply-remote-1');
  assert.equal(event.details.remoteId, 'reply-remote-1');
});

test('follow recovery confirms public visibility without requiring a challenge badge', () => {
  const items = createWorkflowPublicActionRecoveryEvidence([{
    jobId: 'follow-recovery-1',
    kind: 'follow-agent',
    jobState: 'completed',
    publicReadback: 'visible',
    publicVerificationStatus: 'not-required',
    resolution: { state: 'visible' },
    publicReadbackEvidence: {
      available: true,
      visible: true,
      verificationStatus: 'not-required',
      renderedVerificationStatus: 'not-required',
      readbackSource: 'anonymous-public-agent-profile',
      readbackAt: scheduledAt
    }
  }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].publicActionStatus, 'published');
  assert.equal(items[0].publicReadbackStatus, 'visible');
  assert.equal(items[0].verificationRequired, false);
  const event = createWorkflowPublicActionEvent({ heartbeatId, at: scheduledAt, evidence: items[0] });
  assert.equal(event.type, 'public-action-readback-updated');
  assert.equal(event.details.verificationRequired, false);
  assert.equal(event.details.publicVerificationStatus, 'not-required');
});

test('a fully Verified public action readback clears the earlier submitted hold', () => {
  const statuses = derivePublicActionWorkflowStatuses(
    { status: 'submitted', job: { id: 'action-1', kind: 'ordinary-comment', state: 'running' } },
    {
      status: 'processed',
      job: { id: 'action-1', kind: 'ordinary-comment', state: 'completed' },
      resolution: { state: 'visible', retryable: false },
      publicReadback: 'visible',
      publicVerificationStatus: 'verified',
      publicReadbackEvidence: {
        visible: true,
        remoteId: 'comment-remote-1',
        threadListed: true,
        verificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          found: true, verified: true, commentId: 'comment-remote-1',
          source: 'public-post-page-html'
        }
      }
    }
  );
  assert.deepEqual(statuses, {
    publicActionStatus: 'published',
    publicActionReadbackStatus: 'published'
  });
  assert.equal(workflowHeartbeatReportStatus({
    status: 'complete',
    notificationStatus: 'complete',
    postQueueStatus: 'empty',
    notificationReplyStatus: 'empty',
    notificationReplyAcknowledgementStatus: 'empty',
    notificationPageCursorStatus: 'committed',
    ...statuses,
    replyWorkPendingCount: 0
  }, { workUnit: null }, 'not-pending'), 'completed');
});

test('publicly visible content without a green badge does not create a heartbeat hold', () => {
  assert.equal(workflowHeartbeatReportStatus({
    status: 'complete',
    publicActionStatus: 'published',
    publicActionReadbackStatus: 'visible-unverified',
    replyWorkPendingCount: 0
  }, { workUnit: null }, 'completed'), 'completed');
});

test('API-only public profile metadata does not complete Workflow readback without rendered visibility', () => {
  const statuses = derivePublicActionWorkflowStatuses(
    { status: 'submitted', job: { id: 'api-only-post', kind: 'post', state: 'running' } },
    {
      status: 'processed',
      job: { id: 'api-only-post', kind: 'post', state: 'deferred', reason: 'public-post-visible-verification-pending' },
      resolution: { state: 'uncertain', retryable: false },
      publicReadback: 'visible-unverified',
      publicReadbackEvidence: {
        visible: true,
        profileListed: true,
        renderedListed: false,
        profileReadbackSource: 'public-profile-api-only-fallback'
      }
    }
  );
  assert.deepEqual(statuses, {
    publicActionStatus: 'readback-pending',
    publicActionReadbackStatus: 'readback-pending'
  });
});

test('rendered public post listing without a green badge completes publication readback', () => {
  const statuses = derivePublicActionWorkflowStatuses(
    { status: 'submitted', job: { id: 'visible-post', kind: 'post', state: 'running' } },
    {
      status: 'processed',
      job: { id: 'visible-post', kind: 'post', state: 'completed' },
      resolution: { state: 'visible', retryable: false },
      publicReadback: 'visible-unverified',
      publicVerificationStatus: 'pending',
      publicReadbackEvidence: {
        visible: true,
        profileListed: true,
        renderedListed: true,
        profileReadbackSource: 'rendered-public-profile-posts-tab-and-api'
      }
    }
  );
  assert.deepEqual(statuses, {
    publicActionStatus: 'published',
    publicActionReadbackStatus: 'published'
  });
});

test('API-visible public actions without an exact public listing remain held in the heartbeat report', () => {
  const statuses = derivePublicActionWorkflowStatuses(
    { status: 'submitted', job: { id: 'action-2', kind: 'ordinary-comment', state: 'running' } },
    {
      status: 'processed',
      job: { id: 'action-2', kind: 'ordinary-comment', state: 'deferred' },
      resolution: { state: 'uncertain', retryable: false },
      publicReadback: 'visible-unverified',
      publicVerificationStatus: 'pending'
    }
  );
  assert.deepEqual(statuses, {
    publicActionStatus: 'readback-pending',
    publicActionReadbackStatus: 'readback-pending'
  });
  assert.equal(workflowHeartbeatReportStatus({
    status: 'complete',
    notificationStatus: 'complete',
    postQueueStatus: 'empty',
    notificationReplyStatus: 'empty',
    notificationReplyAcknowledgementStatus: 'empty',
    notificationPageCursorStatus: 'committed',
    ...statuses,
    replyWorkPendingCount: 0
  }, { workUnit: null }, 'not-pending'), 'completed-with-holds');
});

test('a Verified action with a separate held follow-up remains a heartbeat hold', () => {
  const statuses = derivePublicActionWorkflowStatuses(
    { status: 'submitted', job: { id: 'action-3', kind: 'post', state: 'running' } },
    {
      status: 'processed',
      job: { id: 'action-3', kind: 'post', state: 'deferred' },
      resolution: { state: 'visible', retryable: false },
      publicReadback: 'visible',
      publicVerificationStatus: 'verified',
      publicReadbackEvidence: {
        visible: true,
        profileListed: true,
        renderedListed: true,
        profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
        verificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: { found: true, verified: true, source: 'public-post-page-html' }
      }
    }
  );
  assert.deepEqual(statuses, {
    publicActionStatus: 'published-with-hold',
    publicActionReadbackStatus: 'published-with-hold'
  });
});


test('unverified community recovery evidence keeps the heartbeat report on hold', () => {
  const status = workflowHeartbeatReportStatus({
    status: 'complete',
    publicActionRecoveryEvidence: [{
      actionId: 'recovered-comment-1',
      actionKind: 'thread-participation',
      publicActionStatus: 'readback-pending'
    }]
  }, { workUnit: null }, 'completed');
  assert.equal(status, 'completed-with-holds');
});

test('public-action selection trusts a completed inbox page or an explicitly saved reply backlog', () => {
  assert.deepEqual(createWorkflowNotificationSyncSummary({
    notificationOutcome: { status: 'pending-cursor-commit' },
    postQueueOutcome: { replyWorkPendingCount: 0 },
    replyOutcome: { jobId: null }
  }), {
    available: true,
    durableBacklogAvailable: false
  });

  assert.deepEqual(createWorkflowNotificationSyncSummary({
    notificationOutcome: { status: 'unavailable' },
    postQueueOutcome: { replyWorkPendingCount: 0 },
    replyOutcome: { jobId: 'notification-reply:saved-job' }
  }), {
    available: false,
    durableBacklogAvailable: true
  });

  assert.deepEqual(createWorkflowNotificationSyncSummary({
    notificationOutcome: { status: 'unavailable' },
    postQueueOutcome: { replyWorkPendingCount: 0 },
    replyOutcome: { jobId: null }
  }), {
    available: false,
    durableBacklogAvailable: false
  });
});

test('initializes one heartbeat-scoped budget snapshot and completes through durable steps', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: runtime.factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.heartbeatId, heartbeatId);
  assert.equal(outcome.envelope.scopeId, heartbeatId);
  assert.equal(outcome.envelope.scheduledAt, scheduledAt);
  assert.equal(outcome.envelope.phase, 'complete');
  assert.equal(outcome.envelope.stepCount, 9);
  assert.equal(step.calls.length, outcome.envelope.stepCount,
    'the durable step counter must include initialization as well as every later step');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['research-discovery'].remaining, 7);
  assert.deepEqual(runtime.calls[0], { workProfile: 'b', budgetScopeId: heartbeatId });
  assert.deepEqual(runtime.calls.inboxLimits, [5], 'Profile B reads a bounded resumable inbox slice');
  assert.deepEqual(runtime.calls.postQueueLimits, [1], 'Profile B inspects one post before protected discovery');
  assert.equal(step.calls[0].name, 'rusty-research:' + heartbeatId + ':initialize');
  assert.ok(step.calls[2].name.includes(':notification-page:'));
  assert.ok(step.calls[3].name.includes(':notification-page:'));
  assert.equal(step.calls.some(call => call.name.includes(':notification-home:')), false);
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});


test('Profile A initialization schedules all five daily original post slots', async () => {
  const now = '2026-12-25T09:15:00.000Z';
  const runtime = runtimeFactoryCalls({ includePostScheduling: true, now });
  const outcome = await runResearchWorkflowInstance({
    event: { payload: {
      heartbeatId: 'rusty-online-20261225091500000',
      scheduledAt: now,
      workProfile: 'a'
    } },
    step: durableStepStore(),
    env: {},
    runtimeFactory: runtime.factory
  });

  assert.equal(outcome.postScheduling.status, 'complete');
  assert.equal(outcome.postScheduling.localDate, '2026-12-25');
  assert.equal(outcome.postScheduling.slotsChecked, 5);
  assert.equal(outcome.postScheduling.jobsCreated, 5);
  assert.equal(runtime.postSlots.length, 5);
  assert.equal(runtime.postJobs.size, 5);
  assert.ok([...runtime.postJobs.values()].some(job => job.scheduledAt === '2026-12-25T09:00:00.000Z'));
  assert.ok([...runtime.postJobs.values()].every(job => job.state === 'queued'));
});

test('a post-slot scheduling failure is reported as a heartbeat hold', () => {
  const status = workflowHeartbeatReportStatus({
    status: 'complete',
    postScheduling: { status: 'failed', reason: 'd1-daily-write-limit-reached' }
  }, { workUnit: null }, 'completed');
  assert.equal(status, 'completed-with-holds');
});

test('Profile B never schedules original post slots', async () => {
  const now = '2026-12-25T09:45:00.000Z';
  const runtime = runtimeFactoryCalls({ includePostScheduling: true, now });
  const outcome = await runResearchWorkflowInstance({
    event: { payload: {
      heartbeatId: 'rusty-online-20261225094500000',
      scheduledAt: now,
      workProfile: 'b'
    } },
    step: durableStepStore(),
    env: {},
    runtimeFactory: runtime.factory
  });

  assert.equal(outcome.postScheduling.status, 'not-applicable');
  assert.equal(runtime.postSlots.length, 0);
  assert.equal(runtime.postJobs.size, 0);
});

test('Profile B completes protected discovery before it reads the notification inbox', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls({ discoveryDue: true });
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: runtime.factory
  });

  assert.equal(outcome.heartbeatId, heartbeatId);
  assert.ok(runtime.calls.researchUnits.length >= 8, 'seven source reads and discovery finalization run before notifications');
  assert.ok(runtime.calls.events.includes('research-discussion-source'));
  assert.ok(runtime.calls.events.includes('research-discussion-discovery'));
  assert.ok(runtime.calls.events.indexOf('research-discussion-source') <
    runtime.calls.events.indexOf('notification-inbox'));
  assert.ok(runtime.calls.events.indexOf('research-discussion-discovery') <
    runtime.calls.events.indexOf('notification-inbox'));
  assert.equal(runtime.calls.inboxLimits[0], 5);
  assert.ok(outcome.protectedResearchSteps >= 8);
  assert.equal(outcome.protectedResearchStatus, 'complete',
    'the protected slice must finish discovery rather than stopping at its former 11-unit ceiling');
  assert.ok(outcome.envelope.stepCount < 48, 'protected discovery must leave room for notifications and public actions');
});

test('Profile B read-only Workflow persists its durable D1 heartbeat report', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: runtime.factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.heartbeatReportStatus, 'completed');
  assert.equal(outcome.heartbeatReport.heartbeatId, heartbeatId);
  assert.equal(outcome.heartbeatReport.status, 'completed');
  assert.equal(runtime.repository.reports.length, 1);
  assert.ok(step.calls.some(call => call.name.includes(':report:')));
  assert.equal(outcome.envelope.phase, 'complete');
});

test('derives a stable Profile B heartbeat from a natural Workflow :45 schedule event', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const event = {
    schedule: {
      cron: '15,45 * * * *',
      scheduledTime: Date.parse('2026-12-21T20:45:46.000Z')
    }
  };
  const outcome = await runResearchWorkflowInstance({
    event, step, env: {}, runtimeFactory: runtime.factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.heartbeatId, 'rusty-cron-20261221204500000');
  assert.equal(outcome.workProfile, 'b');
  assert.equal(outcome.envelope.scopeId, outcome.heartbeatId);
  assert.equal(outcome.envelope.scheduledAt, '2026-12-21T20:45:00.000Z');
  assert.deepEqual(runtime.calls[0], {
    workProfile: 'b',
    budgetScopeId: 'rusty-cron-20261221204500000'
  });

  const replay = await runResearchWorkflowInstance({
    event, step, env: {}, runtimeFactory: runtime.factory
  });
  assert.equal(replay.heartbeatId, outcome.heartbeatId);
  assert.equal(replay.envelope.scopeId, outcome.envelope.scopeId);
});

test('derives Profile A only for the natural Workflow :15 schedule event', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const outcome = await runResearchWorkflowInstance({
    event: {
      schedule: {
        cron: '15,45 * * * *',
        scheduledTime: Date.parse('2026-12-21T20:15:46.000Z')
      }
    },
    step,
    env: {},
    runtimeFactory: runtime.factory
  });

  assert.equal(outcome.workProfile, 'a');
  assert.equal(outcome.heartbeatId, 'rusty-cron-20261221201500000');
  assert.deepEqual(runtime.calls[0], {
    workProfile: 'a',
    budgetScopeId: 'rusty-cron-20261221201500000'
  });
});

test('rejects Workflow schedule events outside the approved Cron and UTC minute slots', async () => {
  for (const schedule of [
    { cron: '0 * * * *', scheduledTime: Date.parse('2026-12-22T03:45:00.000Z') },
    { cron: '15,45 * * * *', scheduledTime: Date.parse('2026-12-22T03:44:00.000Z') },
    { cron: '15,45 * * * *', scheduledTime: 'not-a-date' }
  ]) {
    const step = durableStepStore();
    const runtime = runtimeFactoryCalls();
    await assert.rejects(
      runResearchWorkflowInstance({
        event: { schedule }, step, env: {}, runtimeFactory: runtime.factory
      }),
      /research Workflow schedule|research Workflow scheduled time/u
    );
    assert.equal(step.calls.length, 0);
    assert.equal(runtime.calls.length, 0);
  }
});

test('acknowledges only selected rendered-verified replies before selecting new reply work', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const events = [];
  const renderedReadbackEvidence = {
    available: true,
    visible: true,
    threadListed: true,
    verificationStatus: 'verified',
    remoteId: 'reply-verified-existing',
    readbackAt: scheduledAt,
    readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
    renderedVerificationStatus: 'verified',
    renderedBadgeEvidence: {
      source: 'public-post-page-html', found: true, verified: true
    }
  };
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.ports.notifications.selectReplyAcknowledgementWorkUnit = async ({ checkedAt }) => {
      events.push('reply-acknowledgement-selection');
      assert.equal(checkedAt, scheduledAt);
      return {
        status: 'available',
        notificationId: 'moltbook-notification:verified-existing',
        replyJobId: 'notification-reply:verified-existing',
        renderedReadbackEvidence
      };
    };
    instance.ports.notifications.acknowledgeReplyWorkUnit = async input => {
      events.push('reply-acknowledgement');
      assert.deepEqual(input, {
        notificationId: 'moltbook-notification:verified-existing',
        replyJobId: 'notification-reply:verified-existing',
        acknowledgedAt: scheduledAt,
        renderedReadbackEvidence
      });
      return {
        status: 'acknowledged',
        notificationId: input.notificationId,
        replyJobId: input.replyJobId,
        acknowledgedAt: input.acknowledgedAt
      };
    };
    instance.ports.notifications.selectReplyWorkUnit = async () => {
      events.push('new-reply-selection');
      return { status: 'empty', selectedCount: 0 };
    };
    instance.ports.notifications.commitInboxPageWorkUnit = async () => {
      events.push('inbox-page-cursor-commit');
      return { status: 'committed', pageCursorHasMore: false };
    };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.notificationReplyAcknowledgementStatus, 'acknowledged');
  assert.deepEqual(events, [
    'inbox-page-cursor-commit',
    'reply-acknowledgement-selection',
    'reply-acknowledgement',
    'new-reply-selection'
  ]);
  assert.ok(step.calls.some(call => call.name.includes(':notification-reply:')));
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});

test('selects protected research before processing public notification posts', async () => {
  const step = durableStepStore();
  const events = [];
  const researchRepository = {
    async getNextJoinedConversationWorkUnit() { events.push('research-selection'); return null; },
    async getNextDiscussionCandidateWorkUnit() { return null; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-22T00:00:00.000Z'; }
  };
  const runtimeFactory = (_env, options) => {
    const currentSnapshot = options.subrequestBudgetSnapshot ??
      budgetSnapshot(options.budgetScopeId, options.workProfile);
    return {
      repository: createHeartbeatReportRepository(),
      researchRepository,
      getSubrequestBudgetSnapshot: () => currentSnapshot,
      ports: {
        notifications: {
          async getInboxPageCursorWorkUnit() { return null; },
          async readInboxPageWorkUnit() {
            return {
              status: 'available',
              page: {
                publicItems: [{ id: 'inbox-event-1', type: 'comment_reply', post_id: 'post-queue-1' }],
                nextCursor: null,
                hasMore: false
              }
            };
          },
          async persistInboxItemWorkUnit() {
            return { status: 'persisted', category: 'comment_reply' };
          },
          async commitInboxPageWorkUnit() {
            events.push('inbox-page-cursor-commit');
            return { status: 'committed', pageCursorHasMore: false };
          },
          async selectPostQueueWorkUnit(input) {
            events.push('post-queue-selection');
            assert.deepEqual(input.currentPagePostIds, ['post-queue-1']);
            return {
              status: 'available',
              posts: [{
                postId: 'unrelated-saved-post',
                postNotifiedCommentIds: [],
                homeReportedCount: 0,
                homeLatestAt: null,
                eventType: null,
                pageCursor: null,
                processedCommentIds: [],
                pendingNotifications: [],
                pendingNotificationCount: 0,
                pendingNotificationsTruncated: false,
                isPrioritizedRetry: false
              }],
              hasMore: false,
              remainingCount: 0,
              nextScanCursor: 'post-queue-1'
            };
          },
          async processCommentWorkUnit() {
            events.push('comment-work-unit');
            return {
              status: 'no-eligible-comment',
              checkpoint: {
                cursor: null,
                nextCursor: null,
                hasMoreSelected: false,
                hasMorePages: false,
                limit: 50
              }
            };
          },
          async commitCommentPageWorkUnit() {
            events.push('comment-cursor-commit');
            return {
              status: 'committed',
              committed: true,
              cursor: null,
              hasMorePages: false
            };
          },
          async commitPostQueueWorkUnit(input) {
            events.push('post-scan-cursor-commit');
            assert.equal(input.nextScanCursor, 'unrelated-saved-post');
            return {
              status: 'committed',
              committed: true,
              scanCursor: 'post-queue-1'
            };
          },
          async selectReplyAcknowledgementWorkUnit() {
            events.push('reply-acknowledgement-selection');
            return { status: 'empty' };
          },
          async acknowledgeReplyWorkUnit() { throw new Error('no verified reply is ready to acknowledge'); },
          async selectReplyWorkUnit() {
            events.push('reply-selection');
            return {
              status: 'available',
              notificationId: 'moltbook-notification:comment-work-unit',
              selectedCount: 1
            };
          },
          async draftReplyWorkUnit(input) {
            events.push('reply-draft');
            assert.equal(input.notificationId, 'moltbook-notification:comment-work-unit');
            return {
              status: 'queued',
              jobId: 'notification-reply:comment-work-unit',
              draftAttempts: 1,
              draftAccepted: 1
            };
          }
        },
        research: {
          async runCycle() {
            return {
              workUnit: { completed: true },
              subrequestBudgetSnapshot: currentSnapshot
            };
          }
        }
      }
    };
  };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory
  });
  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.postQueueStatus, 'complete');
  assert.equal(outcome.postQueuePostsProcessed, 1);
  assert.ok(events.indexOf('post-queue-selection') < events.indexOf('comment-work-unit'));
  assert.ok(events.indexOf('comment-work-unit') < events.indexOf('comment-cursor-commit'));
  assert.ok(events.indexOf('comment-cursor-commit') < events.indexOf('post-scan-cursor-commit'));
  assert.ok(events.indexOf('post-scan-cursor-commit') < events.indexOf('reply-acknowledgement-selection'));
  assert.ok(events.indexOf('reply-acknowledgement-selection') < events.indexOf('reply-selection'));
  assert.ok(events.indexOf('inbox-page-cursor-commit') < events.indexOf('post-queue-selection'));
  assert.ok(events.indexOf('inbox-page-cursor-commit') < events.indexOf('reply-acknowledgement-selection'));
  assert.ok(events.indexOf('reply-selection') < events.indexOf('reply-draft'));
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});

test('commits a persisted inbox page before current-page comment scanning finishes', async () => {
  const step = durableStepStore();
  const events = [];
  const researchRepository = {
    async getNextJoinedConversationWorkUnit() { events.push('research-selection'); return null; },
    async getNextDiscussionCandidateWorkUnit() { return null; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-22T00:00:00.000Z'; }
  };
  const runtimeFactory = (_env, options) => {
    const currentSnapshot = options.subrequestBudgetSnapshot ??
      budgetSnapshot(options.budgetScopeId, options.workProfile);
    return {
      repository: createHeartbeatReportRepository(),
      researchRepository,
      getSubrequestBudgetSnapshot: () => currentSnapshot,
      ports: {
        notifications: {
          async getInboxPageCursorWorkUnit() { return null; },
          async readInboxPageWorkUnit() {
            return {
              status: 'available',
              page: {
                publicItems: [{ id: 'inbox-event-1', type: 'comment_reply', post_id: 'post-queue-1' }],
                nextCursor: 'saved-page-2',
                hasMore: true
              }
            };
          },
          async persistInboxItemWorkUnit() {
            return { status: 'persisted', category: 'comment_reply' };
          },
          async commitInboxPageWorkUnit() {
            events.push('inbox-page-cursor-commit');
            return { status: 'committed', pageCursorHasMore: true };
          },
          async selectPostQueueWorkUnit(input) {
            events.push('post-queue-selection');
            assert.deepEqual(input.currentPagePostIds, ['post-queue-1']);
            assert.equal(input.limit, 1);
            return {
              status: 'available',
              orderedPostIds: ['post-queue-1', 'unrelated-saved-post'],
              posts: [{
                postId: 'unrelated-saved-post',
                postNotifiedCommentIds: [],
                homeReportedCount: 0,
                homeLatestAt: null,
                eventType: null,
                pageCursor: null,
                processedCommentIds: [],
                pendingNotifications: [],
                pendingNotificationCount: 0,
                pendingNotificationsTruncated: false,
                isPrioritizedRetry: false
              }],
              hasMore: true,
              remainingCount: 1,
              currentPagePendingPostIds: ['post-queue-1'],
              pagePostIds: ['post-queue-1'],
              nextScanCursor: 'unrelated-saved-post'
            };
          },
          async processCommentWorkUnit() {
            events.push('comment-work-unit');
            return {
              status: 'no-eligible-comment',
              checkpoint: {
                cursor: null,
                nextCursor: null,
                hasMoreSelected: false,
                hasMorePages: false,
                limit: 50
              }
            };
          },
          async commitCommentPageWorkUnit() {
            events.push('comment-cursor-commit');
            return {
              status: 'committed',
              committed: true,
              cursor: null,
              hasMorePages: false
            };
          },
          async commitPostQueueWorkUnit(input) {
            events.push('post-scan-cursor-commit');
            assert.equal(input.nextScanCursor, 'unrelated-saved-post');
            return {
              status: 'committed',
              committed: true,
              scanCursor: 'unrelated-saved-post'
            };
          },
          async selectReplyAcknowledgementWorkUnit() {
            events.push('reply-acknowledgement-selection');
            return { status: 'empty' };
          },
          async acknowledgeReplyWorkUnit() { throw new Error('no verified reply is ready to acknowledge'); },
          async selectReplyWorkUnit() {
            events.push('reply-selection');
            return {
              status: 'available',
              notificationId: 'moltbook-notification:comment-work-unit',
              selectedCount: 1
            };
          },
          async draftReplyWorkUnit(input) {
            events.push('reply-draft');
            assert.equal(input.notificationId, 'moltbook-notification:comment-work-unit');
            return {
              status: 'queued',
              jobId: 'notification-reply:comment-work-unit',
              draftAttempts: 1,
              draftAccepted: 1
            };
          }
        },
        research: {
          async runCycle() {
            return {
              workUnit: { completed: true },
              subrequestBudgetSnapshot: currentSnapshot
            };
          }
        }
      }
    };
  };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory
  });
  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.postQueueStatus, 'more-pending');
  assert.equal(outcome.postQueuePostsProcessed, 1);
  assert.equal(outcome.postQueueCurrentPageRemainingCount, 1,
    'the current page still has post work after this bounded selection');
  assert.ok(events.indexOf('inbox-page-cursor-commit') < events.indexOf('post-queue-selection'));
  assert.ok(events.indexOf('post-queue-selection') < events.indexOf('comment-work-unit'));
  assert.ok(events.indexOf('comment-work-unit') < events.indexOf('comment-cursor-commit'));
  assert.ok(events.indexOf('comment-cursor-commit') < events.indexOf('post-scan-cursor-commit'));
  assert.equal(events.includes('reply-acknowledgement-selection'), true);
  assert.equal(events.includes('reply-selection'), true);
  assert.equal(events.includes('reply-draft'), true);
  assert.equal(outcome.notificationPageCursorStatus, 'committed');
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'saved-page-2');
  assert.equal(outcome.envelope.cursor.nextNotificationPageCursor, null);
  assert.equal(outcome.envelope.cursor.notificationPageHasMore, false);
  assert.equal(events.includes('inbox-page-cursor-commit'), true);
  assert.equal(outcome.notificationLaneDeferredReason, null);
  assert.deepEqual(outcome.notificationDeferredWorkUnits, []);
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});

test('Profile B can draft saved notification replies while comment-page work remains deferred', async () => {
  const step = durableStepStore();
  const events = [];
  const researchRepository = {
    async getNextJoinedConversationWorkUnit() { events.push('research-selection'); return null; },
    async getNextDiscussionCandidateWorkUnit() { return null; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-22T00:00:00.000Z'; }
  };
  const runtimeFactory = (_env, options) => {
    const currentSnapshot = options.subrequestBudgetSnapshot ??
      budgetSnapshot(options.budgetScopeId, options.workProfile);
    return {
      repository: createHeartbeatReportRepository(),
      researchRepository,
      getSubrequestBudgetSnapshot: () => currentSnapshot,
      ports: {
        notifications: {
          async getInboxPageCursorWorkUnit() { return null; },
          async readInboxPageWorkUnit() {
            return {
              status: 'available',
              page: {
                publicItems: [{ id: 'inbox-event-1', type: 'comment_reply', post_id: 'post-queue-1' }],
                nextCursor: 'saved-page-2',
                hasMore: true
              }
            };
          },
          async persistInboxItemWorkUnit() {
            return { status: 'persisted', category: 'comment_reply' };
          },
          async commitInboxPageWorkUnit() {
            events.push('inbox-page-cursor-commit');
            return { status: 'committed', pageCursorHasMore: true };
          },
          async selectPostQueueWorkUnit(input) {
            events.push('post-queue-selection');
            assert.deepEqual(input.currentPagePostIds, ['post-queue-1']);
            assert.equal(input.limit, 1);
            return {
              status: 'available',
              posts: [{
                postId: 'post-queue-1',
                postNotifiedCommentIds: [],
                homeReportedCount: 0,
                homeLatestAt: null,
                eventType: null,
                pageCursor: null,
                processedCommentIds: [],
                pendingNotifications: [],
                pendingNotificationCount: 0,
                pendingNotificationsTruncated: false,
                isPrioritizedRetry: false
              }],
              hasMore: true,
              remainingCount: 1,
              nextScanCursor: 'post-queue-1'
            };
          },
          async processCommentWorkUnit() {
            events.push('comment-work-unit');
            return {
              status: 'deferred',
              reason: 'protected-request-budget-exhausted',
              checkpoint: {
                cursor: null,
                nextCursor: null,
                hasMoreSelected: false,
                hasMorePages: false,
                limit: 50
              }
            };
          },
          async commitCommentPageWorkUnit() { throw new Error('deferred comment work must not advance its cursor'); },
          async commitPostQueueWorkUnit() { throw new Error('deferred post work must not advance its scan cursor'); },
          async selectReplyAcknowledgementWorkUnit() {
            events.push('reply-acknowledgement-selection');
            return { status: 'empty' };
          },
          async acknowledgeReplyWorkUnit() { throw new Error('no verified reply is ready to acknowledge'); },
          async selectReplyWorkUnit() {
            events.push('reply-selection');
            return {
              status: 'available',
              notificationId: 'notification-reply-queued',
              selectedCount: 1
            };
          },
          async draftReplyWorkUnit({ notificationId }) {
            events.push('reply-draft');
            assert.equal(notificationId, 'notification-reply-queued');
            return {
              status: 'queued',
              jobId: 'notification-reply:queued',
              draftAttempts: 1,
              draftAccepted: 1
            };
          }
        },
        research: {
          async runCycle() {
            return {
              workUnit: { completed: true },
              subrequestBudgetSnapshot: currentSnapshot
            };
          }
        }
      }
    };
  };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory
  });
  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.postQueueStatus, 'deferred');
  assert.equal(outcome.postQueuePostsProcessed, 0);
  assert.ok(events.indexOf('post-queue-selection') < events.indexOf('comment-work-unit'));
  assert.equal(events.includes('comment-cursor-commit'), false);
  assert.equal(events.includes('post-scan-cursor-commit'), false);
  assert.equal(events.includes('reply-acknowledgement-selection'), true);
  assert.equal(events.includes('reply-selection'), true);
  assert.equal(events.includes('reply-draft'), true);
  assert.equal(outcome.notificationReplyStatus, 'queued');
  assert.equal(outcome.notificationReplyAcknowledgementStatus, 'empty');
  assert.equal(outcome.notificationReplyJobId, 'notification-reply:queued');
  assert.equal(outcome.notificationReplyDraftAccepted, 1);
  assert.equal(outcome.notificationPageCursorStatus, 'committed');
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'saved-page-2');
  assert.equal(outcome.envelope.cursor.nextNotificationPageCursor, null);
  assert.equal(outcome.envelope.cursor.notificationPageHasMore, false);
  assert.equal(events.includes('inbox-page-cursor-commit'), true);
  assert.ok(events.indexOf('inbox-page-cursor-commit') < events.indexOf('post-queue-selection'));
  assert.ok(events.indexOf('research-selection') < events.indexOf('post-queue-selection'));
  assert.ok(events.indexOf('research-selection') < events.indexOf('comment-work-unit'));
  assert.equal(outcome.notificationLaneDeferredReason, null);
  assert.equal(outcome.notificationDeferredWorkUnits[0].kind, 'notification-comment');
  assert.equal(outcome.notificationDeferredWorkUnits[0].reason, 'protected-request-budget-exhausted');
  assert.equal(outcome.envelope.workUnit, null);
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});


test('multiple saved replies do not hold the inbox cursor after one durable reply draft', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  let pageCursorCommits = 0;
  const events = [];
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.ports.notifications.selectReplyWorkUnit = async () => {
      events.push('reply-selection');
      return {
        status: 'available',
        notificationId: 'moltbook-notification:oldest-pending',
        selectedCount: 2
      };
    };
    instance.ports.notifications.draftReplyWorkUnit = async ({ notificationId }) => {
      events.push('reply-draft');
      assert.equal(notificationId, 'moltbook-notification:oldest-pending');
      return {
        status: 'queued',
        jobId: 'notification-reply:oldest-pending',
        draftAttempts: 1,
        draftAccepted: 1
      };
    };
    instance.ports.notifications.commitInboxPageWorkUnit = async () => {
      pageCursorCommits += 1;
      events.push('inbox-page-cursor-commit');
      return { status: 'committed', pageCursorHasMore: false };
    };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.notificationReplyStatus, 'queued');
  assert.equal(outcome.notificationReplyJobsPersisted, 1);
  assert.equal(outcome.notificationPageCursorStatus, 'committed');
  assert.equal(pageCursorCommits, 1);
  assert.deepEqual(events, ['inbox-page-cursor-commit', 'reply-selection', 'reply-draft']);
  assert.equal(outcome.notificationLaneDeferredReason, null);
  assert.equal(outcome.envelope.workUnit, null);
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});

test('a terminal held notification draft does not pin the inbox cursor or starve unrelated work', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  let pageCursorCommits = 0;
  const events = [];
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.ports.notifications.selectReplyWorkUnit = async () => {
      events.push('reply-selection');
      return {
        status: 'available',
        notificationId: 'moltbook-notification:rejected',
        selectedCount: 3
      };
    };
    instance.ports.notifications.draftReplyWorkUnit = async () => {
      events.push('reply-draft');
      return {
        status: 'held',
        reason: 'notification-draft-content-rejected',
        jobId: null,
        draftAttempts: 1,
        draftAccepted: 0
      };
    };
    instance.ports.notifications.commitInboxPageWorkUnit = async () => {
      pageCursorCommits += 1;
      events.push('inbox-page-cursor-commit');
      return { status: 'committed', pageCursorHasMore: false };
    };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.notificationReplyStatus, 'held');
  assert.equal(outcome.notificationReplyJobsPersisted, 0);
  assert.equal(outcome.notificationPageCursorStatus, 'committed');
  assert.equal(pageCursorCommits, 1);
  assert.deepEqual(events, ['inbox-page-cursor-commit', 'reply-selection', 'reply-draft']);
  assert.equal(outcome.notificationLaneDeferredReason, null);
  assert.equal(outcome.envelope.workUnit, null);
  assert.ok(step.calls.every(call => call.options.retries?.limit === 0));
});

test('replay reuses the persisted initialization and completed research steps without recreating runtimes', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const event = { payload: { heartbeatId, scheduledAt, workProfile: 'b' } };

  const first = await runResearchWorkflowInstance({
    event, step, env: {}, runtimeFactory: runtime.factory
  });
  const callsAfterFirst = runtime.calls.length;

  const replay = await runResearchWorkflowInstance({
    event,
    step,
    env: {},
    runtimeFactory() {
      throw new Error('a replayed durable Workflow must not recreate its runtime');
    }
  });

  assert.deepEqual(replay, first);
  assert.equal(runtime.calls.length, callsAfterFirst);
  assert.equal(step.calls.filter(call => call.name.endsWith(':initialize')).length, 2);
  assert.equal(new Set(step.calls.map(call => call.name)).size, 9);
});

test('an unclassified inbox event holds its cursor but does not starve the research phase', async () => {
  const step = durableStepStore();
  const researchRepository = {
    async getNextJoinedConversationWorkUnit() { return null; },
    async getNextDiscussionCandidateWorkUnit() { return null; },
    async listResearchRecords() { return []; },
    async getSchedule() { return '2026-12-22T00:00:00.000Z'; }
  };
  const factoryCalls = [];
  const runtimeFactory = (_env, options) => {
    factoryCalls.push(options);
    let currentSnapshot = options.subrequestBudgetSnapshot ?? budgetSnapshot(options.budgetScopeId, options.workProfile);
    return {
      repository: createHeartbeatReportRepository(),
      researchRepository,
      getSubrequestBudgetSnapshot: () => currentSnapshot,
      ports: {
        notifications: {
          async getInboxPageCursorWorkUnit() { return 'saved-page-1'; },
          async readInboxPageWorkUnit(input) {
            assert.equal(input.cursor, 'saved-page-1');
            const lane = currentSnapshot.lanes.notifications;
            currentSnapshot = {
              ...currentSnapshot,
              lanes: {
                ...currentSnapshot.lanes,
                notifications: { ...lane, used: lane.used + 1, remaining: lane.remaining - 1 }
              }
            };
            return {
              status: 'available',
              page: {
                publicItems: [{ id: 'unknown-event', type: 'future_event_type' }],
                nextCursor: 'saved-page-2',
                hasMore: true
              }
            };
          },
          async persistInboxItemWorkUnit() {
            return {
              status: 'persisted-unclassified',
              persisted: true,
              notificationId: 'moltbook-inbox-notification:unknown-event',
              category: 'unclassified'
            };
          },
          async commitInboxPageWorkUnit(input) {
            assert.equal(input.pageFullyProcessed, false);
            return {
              status: 'held',
              reason: 'inbox-page-work-incomplete',
              pageCursorPersisted: null,
              pageCursorHasMore: true
            };
          },
          async selectPostQueueWorkUnit() {
            return {
              status: 'available',
              posts: [],
              hasMore: false,
              remainingCount: 0,
              nextScanCursor: null
            };
          },
          async selectReplyAcknowledgementWorkUnit() { return { status: 'empty' }; },
          async acknowledgeReplyWorkUnit() { throw new Error('no acknowledgement should be selected'); },
          async selectReplyWorkUnit() {
            return { status: 'empty', selectedCount: 0 };
          }
        },
        research: {
          async runCycle() {
            throw new Error('no research work is due in this test');
          }
        }
      }
    };
  };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory
  });
  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.notificationStatus, 'held');
  assert.equal(outcome.envelope.phase, 'complete');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'saved-page-1');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 1);
  assert.equal(outcome.executedSteps, 9);
  assert.equal(factoryCalls.length, 10,
    'initialisation, protected research preflight, page read, item persistence, cursor decision, acknowledgement selection, reply selection and final research selection each use the expected runtime');
});

test('rejects missing, malformed or mismatched Workflow payloads before creating a runtime', async () => {
  const step = durableStepStore();
  let runtimeCalls = 0;
  const runtimeFactory = () => {
    runtimeCalls += 1;
    return { getSubrequestBudgetSnapshot: () => budgetSnapshot(heartbeatId) };
  };
  for (const payload of [
    null,
    { heartbeatId, scheduledAt, workProfile: 'invalid' },
    { heartbeatId, scheduledAt: 'not-a-date', workProfile: 'b' },
    { heartbeatId: '', scheduledAt, workProfile: 'b' },
    { heartbeatId: 'rusty-online-20261221\n204500000', scheduledAt, workProfile: 'b' },
    { heartbeatId, scheduledAt, workProfile: 'a' },
    { heartbeatId: 'rusty-online-20261221204000001', scheduledAt, workProfile: 'b' },
    { heartbeatId, scheduledAt: '2026-12-21T20:45:01.000Z', workProfile: 'b' },
    { heartbeatId, scheduledAt: '2026-12-21T20:30:00.000Z', workProfile: 'b' }
  ]) {
    await assert.rejects(
      runResearchWorkflowInstance({ event: { payload }, step, env: {}, runtimeFactory })
    );
  }
  assert.equal(runtimeCalls, 0);
  assert.equal(step.calls.length, 0);
});


test('main research Workflow keeps Profile B read-only when no community recovery is due', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const events = [];
  let profileChecks = 0;
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.repository = {
      ...createHeartbeatReportRepository(),
      async getHeartbeatState() {
        return { activeRun: null, lastPublicWriteAt: null };
      },
      async listPendingPublicActionSubmissions(limit) {
        events.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs() {
        events.push(['due-public-jobs']);
        return [];
      },
      async getJob() { throw new Error('no due public action should load a job'); },
      async getPublicActionIntent() { throw new Error('no due public action should load an intent'); },
      async getPublicActionSubmission() { return null; },
      async updateJob() { return true; }
    };
    instance.ports.storage ??= {};
    instance.ports.storage.saveIntent = async () => true;
    instance.ports.storage.updateJob = async () => true;
    instance.ports.storage.reserveUsage = async () => ({ status: 'reserved' });
    instance.ports.storage.beginPublicActionSubmission = async () => ({ status: 'started' });
    instance.ports.storage.savePublicActionSubmissionReceipt = async () => true;
    instance.ports.storage.getPublicOutcome = async () => null;
    instance.ports.storage.recordOutcome = async () => true;
    instance.ports.storage.settleUsage = async () => true;
    instance.ports.storage.savePublicActionPreparation = async () => ({ status: 'prepared' });
    instance.ports.storage.getPendingUsageReservationForJob = async () => ({ status: 'not-found', reservation: null });
    instance.ports.storage.markUsageUncertain = async () => true;
    instance.ports.clock = { now: () => scheduledAt };
    instance.ports.platform = {
      async checkPublicProfile() {
        profileChecks += 1;
        return { available: true, profile: { name: 'rustybollocks' } };
      },
      async submit() { throw new Error('an idle heartbeat must not submit a public action'); },
      async readPublic() { throw new Error('an idle heartbeat must not read back a public action'); }
    };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.publicActionStatus, 'no-due-public-action');
  assert.equal(outcome.publicActionWrites, 0);
  assert.equal(profileChecks, 1, 'the natural heartbeat must check its assigned public profile even when no action is due');
  assert.equal(outcome.heartbeatCompletionStatus, 'not-pending');
  assert.deepEqual(events, [['pending-submissions', 50], ['due-public-jobs']]);
  assert.ok(step.calls.some(call => call.name.includes(':public-write:')));
  assert.equal(outcome.envelope.phase, 'complete');
});


test('main research Workflow checks Profile A on the normal idle path', async () => {
  const profileAScheduledAt = '2026-12-21T20:15:00.000Z';
  const profileAHeartbeatId = 'rusty-online-20261221201500000';
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const events = [];
  let profileChecks = 0;
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.repository = {
      ...createHeartbeatReportRepository(),
      async getHeartbeatState() {
        return { activeRun: null, lastPublicWriteAt: null };
      },
      async listPendingPublicActionSubmissions(limit) {
        events.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs() {
        events.push(['due-public-jobs']);
        return [];
      },
      async getJob() { throw new Error('no due public action should load a job'); },
      async getPublicActionIntent() { throw new Error('no due public action should load an intent'); },
      async getPublicActionSubmission() { return null; },
      async updateJob() { return true; }
    };
    instance.ports.storage ??= {};
    instance.ports.storage.saveIntent = async () => true;
    instance.ports.storage.updateJob = async () => true;
    instance.ports.storage.reserveUsage = async () => ({ status: 'reserved' });
    instance.ports.storage.beginPublicActionSubmission = async () => ({ status: 'started' });
    instance.ports.storage.savePublicActionSubmissionReceipt = async () => true;
    instance.ports.storage.getPublicOutcome = async () => null;
    instance.ports.storage.recordOutcome = async () => true;
    instance.ports.storage.settleUsage = async () => true;
    instance.ports.storage.savePublicActionPreparation = async () => ({ status: 'prepared' });
    instance.ports.storage.getPendingUsageReservationForJob = async () => ({ status: 'not-found', reservation: null });
    instance.ports.storage.markUsageUncertain = async () => true;
    instance.ports.clock = { now: () => '2026-12-21T20:16:00.000Z' };
    instance.ports.platform = {
      async checkPublicProfile() {
        profileChecks += 1;
        return { available: true, profile: { name: 'rustybollocks' } };
      },
      async submit() { throw new Error('an idle heartbeat must not submit a public action'); },
      async readPublic() { throw new Error('an idle heartbeat must not read back a public action'); }
    };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: {
      payload: {
        heartbeatId: profileAHeartbeatId,
        scheduledAt: profileAScheduledAt,
        workProfile: 'a'
      }
    },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.publicActionStatus, 'no-due-public-action');
  assert.equal(outcome.publicActionWrites, 0);
  assert.equal(profileChecks, 1, 'the natural heartbeat must check its assigned public profile even when no action is due');
  assert.equal(outcome.heartbeatCompletionStatus, 'not-pending');
  assert.deepEqual(events, [['pending-submissions', 50], ['due-public-jobs']]);
  assert.ok(step.calls.some(call => call.name.includes(':public-write:')));
  assert.equal(outcome.envelope.phase, 'complete');
});

function publicActionReadyRuntimeFactory(runtime, researchCalls) {
  return (env, options) => {
    const instance = runtime.factory(env, options);
    const researchRepository = instance.researchRepository;
    for (const method of ['getNextJoinedConversationWorkUnit', 'getNextDiscussionCandidateWorkUnit']) {
      const original = researchRepository[method].bind(researchRepository);
      researchRepository[method] = async (...args) => {
        researchCalls.count += 1;
        return original(...args);
      };
    }
    const reportRepository = createHeartbeatReportRepository();
    instance.repository = {
      ...reportRepository,
      async getHeartbeatState() { return { lastPublicWriteAt: null }; },
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return []; },
      async getJob() { return null; },
      async getPublicActionIntent() { return null; },
      async getPublicActionSubmission() { return null; },
      async updateJob() { return true; }
    };
    runtime.reportRepository = instance.repository;
    instance.ports.storage = {
      ...(instance.ports.storage ?? {}),
      async beginPublicActionSubmission() { return { status: 'started' }; },
      async savePublicActionSubmissionReceipt() { return true; },
      async getPublicOutcome() { return null; },
      async recordOutcome() { return true; },
      async settleUsage() { return true; },
      async savePublicActionPreparation() { return { status: 'prepared' }; },
      async getPendingUsageReservationForJob() { return { status: 'not-found', reservation: null }; },
      async markUsageUncertain() { return true; }
    };
    return instance;
  };
}

test('Workflow heartbeat report preserves safe notification inbox read diagnostics', async () => {
  const step = durableStepStore();
  const runId = 'rusty-online-20261226224500000';
  const slot = '2026-12-26T22:45:00.000Z';
  const upstreamError = {
    name: 'MoltbookApiError',
    code: 'GEO_BLOCKED',
    endpoint: '/api/v1/notifications?cursor=private-cursor',
    status: 403,
    platformError: 'geo_blocked',
    platformHint: 'PRIVATE_HINT_MUST_NOT_BE_RECORDED',
    transportErrorName: 'FetchError',
    transportErrorCode: 'HTTP_403',
    transportErrorFingerprint: 'abcdef0123456789',
    fallbackHostTried: true,
    retryAttempts: 1,
    message: 'PRIVATE_NOTIFICATION_TEXT_MUST_NOT_BE_RECORDED'
  };
  const runtime = runtimeFactoryCalls({
    now: slot,
    inboxReadError: upstreamError
  });
  const outcome = await runResearchWorkflowInstance({
    event: {
      payload: {
        heartbeatId: runId,
        scheduledAt: slot,
        workProfile: 'b'
      }
    },
    step,
    env: {},
    runtimeFactory: runtime.factory
  });
  const reportEvent = runtime.repository.events.find(event =>
    event.type === 'heartbeat-report-updated'
  );
  const workflowSummary = reportEvent.details.workflowSummary;
  const expectedError = {
    name: 'MoltbookApiError',
    code: 'GEO_BLOCKED',
    endpoint: '/api/v1/notifications',
    status: 403,
    platformError: 'geo_blocked',
    transportErrorName: 'FetchError',
    transportErrorCode: 'HTTP_403',
    transportErrorFingerprint: 'abcdef0123456789',
    fallbackHostTried: true,
    retryAttempts: 1
  };
  assert.equal(outcome.status, 'complete');
  assert.equal(workflowSummary.notificationInboxReadStatus, 'failed');
  assert.deepEqual(workflowSummary.notificationInboxReadError, expectedError);
  assert.deepEqual(
    runtime.repository.reports[0].proof.notificationInboxDiagnostics[0].error,
    expectedError
  );
  const savedReport = JSON.stringify(runtime.repository.reports[0]);
  assert.equal(savedReport.includes('private-cursor'), false);
  assert.equal(savedReport.includes('PRIVATE_NOTIFICATION_TEXT'), false);
  assert.equal(savedReport.includes('PRIVATE_HINT'), false);
});

test('Workflow heartbeat report preserves durable counters and separates completion from report-update time', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls({
    candidateWorkUnit: {
      kind: 'discussion-candidate',
      recordId: 'discussion-candidate:report-diagnostics'
    },
    incompleteResearch: true,
    researchMetrics: {
      discussionCandidatesDeferred: 1,
      discussionCandidateDeferredReason: 'thread-read-unavailable'
    }
  });
  const runId = 'rusty-online-20261221201500000';
  const slot = '2026-12-21T20:15:00.000Z';
  const publicWriteAt = '2026-12-21T20:15:10.000Z';
  const actualWorkflowFinish = '2026-12-21T20:15:12.000Z';
  const reportUpdatedAt = '2026-12-21T20:16:30.000Z';
  const state = {
    activeRun: {
      runId,
      startedAt: slot,
      leaseExpiresAt: '2026-12-21T21:15:00.000Z'
    },
    nextHeartbeatAt: null,
    postCountByUtcDate: { '2026-12-21': 0 },
    lastPublicWriteAt: null,
    lastPostAttemptAt: null,
    lastCommentLane: {
      dayUtc: '2026-12-21', lane: 'notification', at: '2026-12-21T20:15:00.000Z'
    },
    notificationReplyDailyLimitHold: {
      status: 'exhausted', dayUtc: '2026-12-20', resetAt: '2026-12-21T00:00:00.000Z'
    },
    commentActionsByHeartbeat: { heartbeatId: runId, count: 1 },
    notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: 0 }
  };
  const submittedState = {
    ...state,
    postCountByUtcDate: { '2026-12-21': 1 },
    lastPublicWriteAt: publicWriteAt,
    lastPostAttemptAt: publicWriteAt,
    lastCommentLane: { dayUtc: '2026-12-21', lane: 'discussion', at: publicWriteAt },
    notificationReplyDailyLimitHold: null,
    commentActionsByHeartbeat: { heartbeatId: runId, count: 2 },
    notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: 1 }
  };
  // A D1 repository read returns a fresh, stale snapshot. The public-action
  // Workflow step separately returns the newer in-memory state.
  runtime.repository.getHeartbeatState = async () => structuredClone(state);
  runtime.repository.listPendingPublicActionSubmissions = async () => [];
  runtime.repository.listDueJobs = async () => [];
  runtime.repository.getJob = async () => null;
  runtime.repository.getPublicActionIntent = async () => null;
  runtime.repository.getPublicActionSubmission = async () => null;
  runtime.repository.updateJob = async () => true;
  const factory = (_env, options) => {
    const instance = runtime.factory(_env, options);
    instance.ports.clock = {
      now: () => state.lastRun?.finishedAt ? reportUpdatedAt : actualWorkflowFinish
    };
    instance.ports.storage = {
      async beginPublicActionSubmission() { return { status: 'started' }; },
      async savePublicActionSubmissionReceipt() { return true; },
      async getPublicOutcome() { return null; },
      async recordOutcome() { return true; },
      async settleUsage() { return true; },
      async savePublicActionPreparation() { return { status: 'prepared' }; },
      async getPendingUsageReservationForJob() { return { status: 'not-found', reservation: null }; },
      async markUsageUncertain() { return true; },
      async completeHeartbeat(completedRunId, finishedAt, outcome, nextHeartbeatAt, statePatch) {
        const persistedPatch = structuredClone(statePatch);
        if (persistedPatch.notificationReplyDailyLimitHold === null) {
          delete state.notificationReplyDailyLimitHold;
          delete persistedPatch.notificationReplyDailyLimitHold;
        }
        Object.assign(state, persistedPatch);
        state.activeRun = null;
        state.lastRun = {
          runId: completedRunId,
          status: outcome.status,
          finishedAt,
          reason: outcome.reason ?? null
        };
        return state.lastRun;
      }
    };
    return instance;
  };
  const actionId = 'scheduled-post:2026-12-21:everyday-verdict';
  const pendingHeartbeatCompletion = {
    finishedAt: '2026-12-21T20:15:05.000Z',
    finalStatus: 'idle',
    completionReason: 'idle',
    deadlineReached: false
  };
  const workflowOutcome = await runResearchWorkflowInstance({
    event: {
      payload: {
        heartbeatId: runId,
        scheduledAt: slot,
        workProfile: 'a'
      }
    },
    step,
    env: {},
    runtimeFactory: factory,
    publicActionPreparationStep: async ({ envelope }) => {
      const publicActionEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'public-write',
        workUnit: { kind: 'public-action', recordId: actionId },
        publicWrites: envelope.publicWrites,
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      });
      const publicActionsLane = publicActionEnvelope.subrequestBudgetSnapshot.lanes['public-actions'];
      const snapshotAfterWrite = {
        ...publicActionEnvelope.subrequestBudgetSnapshot,
        lanes: {
          ...publicActionEnvelope.subrequestBudgetSnapshot.lanes,
          'public-actions': {
            ...publicActionsLane,
            used: publicActionsLane.used + 1,
            remaining: publicActionsLane.remaining - 1
          }
        }
      };
      const readbackEnvelope = advanceHeartbeatWorkflowEnvelope(publicActionEnvelope, {
        phase: 'public-readback',
        workUnit: { kind: 'public-readback', recordId: actionId },
        completedWorkUnit: true,
        publicWrites: publicActionEnvelope.publicWrites + 1,
        lastPublicWriteAt: publicWriteAt,
        subrequestBudgetSnapshot: snapshotAfterWrite
      });
      return {
        status: 'prepared',
        actionId,
        job: { id: actionId, kind: 'post', state: 'prepared' },
        publicWrites: readbackEnvelope.publicWrites,
        lastPublicWriteAt: publicWriteAt,
        heartbeatState: submittedState,
        pendingHeartbeatCompletion,
        envelope: readbackEnvelope
      };
    },
    publicActionReadbackStep: async ({ envelope, heartbeatState, pendingHeartbeatCompletion }) => ({
      status: 'processed',
      actionId,
      job: { id: actionId, kind: 'post', state: 'deferred' },
      resolution: { state: 'uncertain', retryable: false, reason: 'post-visible-verification-pending' },
      publicReadback: 'visible-unverified',
      publicVerificationStatus: 'unverified',
      publicReadbackEvidence: {
        available: true,
        visible: true,
        remoteId: 'remote-post',
        verificationStatus: 'pending',
        renderedVerificationStatus: 'unknown',
        renderedBadgeEvidence: {
          source: 'public-profile-posts-tab-html',
          found: false,
          verified: false
        },
        profileListed: false,
        renderedListed: false
      },
      heartbeatState,
      pendingHeartbeatCompletion,
      envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'research-discovery',
        workUnit: null,
        completedWorkUnit: true,
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      })
    })
  });

  const reportEvent = runtime.repository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.equal(workflowOutcome.heartbeatCompletionStatus, 'completed');
// 2026-12-27T07:34:17Z: preserve completion metadata while exposing the post-finalisation lease state; see the incident record.
// 2026-12-27T07:35:36Z: completion-record time is distinct from the final lease finishedAt; see incident record.
  assert.equal(workflowOutcome.pendingHeartbeatCompletion?.finishedAt, '2026-12-21T20:15:05.000Z',
    'the completion record retains its own original completion timestamp');

  assert.equal(workflowOutcome.pendingHeartbeatCompletion?.finalStatus, 'idle');
  assert.equal(workflowOutcome.heartbeatState.activeRun, null,
    'the final Workflow result must expose the persisted post-finalisation lease state');
  assert.equal(workflowOutcome.heartbeatState.lastRun?.runId, runId);
  assert.equal(workflowOutcome.heartbeatState.lastRun?.finishedAt, actualWorkflowFinish);
  assert.equal(state.lastRun.finishedAt, actualWorkflowFinish);
  assert.equal(reportEvent.at, slot,
    'the logical heartbeat event retains its scheduled-slot timestamp for idempotency');
  assert.equal(runtime.repository.reports[0].updatedAt, reportUpdatedAt);
  assert.equal(runtime.repository.reports[0].finishedAt, reportUpdatedAt);
  assert.equal(state.postCountByUtcDate['2026-12-21'], 1,
    'the durable post submission must survive heartbeat finalization');
  assert.equal(state.lastPostAttemptAt, publicWriteAt);
  assert.equal(state.lastCommentLane.lane, 'discussion');
  assert.equal(state.lastCommentLane.at, publicWriteAt);
  assert.equal(Object.prototype.hasOwnProperty.call(state, 'notificationReplyDailyLimitHold'), false,
    'the retired notification-only hold is removed from durable heartbeat state');
  assert.equal(state.lastPublicWriteAt, publicWriteAt);
  assert.equal(state.commentActionsByHeartbeat.count, 2,
    'per-heartbeat comment actions must not be lost during finalization');
  assert.equal(state.notificationReplyActionsByHeartbeat.count, 1,
    'per-heartbeat notification replies must not be lost during finalization');
  assert.equal(runtime.repository.reports[0].dailyActivity.originalPosts.used, 1);
  assert.equal(runtime.repository.reports[0].proof.publicActionEvidence.verificationRequired, true);
  const workflowSummary = reportEvent.details.workflowSummary;
  assert.equal(workflowSummary.workflowStepCount, reportEvent.details.workflowStepCount);
  assert.equal(workflowSummary.workProfile, 'a');
  assert.equal(workflowSummary.notificationPagesRead, 1);
  assert.equal(workflowSummary.notificationReadAttempts, 1);
  assert.equal(workflowSummary.notificationPagePostCount, 0);
  assert.equal(typeof workflowSummary.postQueueStatus, 'string');
  assert.equal(runtime.repository.reports[0].counts.workflowSteps, workflowSummary.workflowStepCount);
});

test('a persisted normal heartbeat report is not overwritten when later completion fails', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const heartbeatState = {
    activeRun: {
      runId: heartbeatId,
      startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-21T21:45:00.000Z'
    },
    nextHeartbeatAt: null
  };
  runtime.repository.getHeartbeatState = async () => structuredClone(heartbeatState);
  const completionFailure = new Error('fixture heartbeat completion failure');
  const runtimeFactory = (_env, options) => {
    const instance = runtime.factory(_env, options);
    instance.repository.getHeartbeatState = async () => structuredClone(heartbeatState);
    Object.assign(instance.repository, {
      async listPendingPublicActionSubmissions() { return []; },
      async listDueJobs() { return []; },
      async getJob() { return null; },
      async getPublicActionIntent() { return null; },
      async getPublicActionSubmission() { return null; },
      async updateJob() { return true; }
    });
    instance.ports.storage = {
      async beginPublicActionSubmission() { return { status: 'started' }; },
      async savePublicActionSubmissionReceipt() { return true; },
      async getPublicOutcome() { return null; },
      async recordOutcome() { return true; },
      async settleUsage() { return true; },
      async savePublicActionPreparation() { return { status: 'prepared' }; },
      async getPendingUsageReservationForJob() { return { status: 'not-found', reservation: null }; },
      async markUsageUncertain() { return true; },
      async completeHeartbeat() { throw completionFailure; }
    };
    return instance;
  };
  const pendingHeartbeatCompletion = {
    finishedAt: '2026-12-21T20:45:10.000Z',
    finalStatus: 'idle',
    completionReason: 'idle',
    deadlineReached: false
  };

  await assert.rejects(runResearchWorkflowInstance({
    event: {
      payload: {
        heartbeatId,
        scheduledAt,
        workProfile: 'b'
      }
    },
    step,
    env: {},
    runtimeFactory,
    publicActionPreparationStep: async ({ envelope }) => ({
      status: 'no-due-public-action',
      publicWrites: 0,
      pendingHeartbeatCompletion,
      heartbeatState,
      envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'research-discovery',
        workUnit: null,
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      })
    })
  }), /heartbeat-completion-not-confirmed/u);

  assert.equal(runtime.repository.reports.length, 1,
    'the normal report and later failure must resolve to one heartbeat report');
  assert.notEqual(runtime.repository.reports[0].status, 'failed',
    'the later failure must not replace the already-persisted normal report');
  assert.equal(runtime.repository.reports[0].heartbeatId, heartbeatId);
  assert.equal(step.calls.filter(call => call.name.includes(':report:')).length, 1,
    'the normal report durable step must complete once');
  assert.equal(step.calls.some(call => call.name.endsWith(':failure-report')), false,
    'the outer catch must not write a failure report after the normal report is confirmed');
});

test('a failed Workflow writes a safe failed D1 report without changing its active lease or recovery alarm', async () => {
  const step = durableStepStore();
  const repository = createHeartbeatReportRepository();
  const heartbeatState = {
    activeRun: {
      runId: 'rusty-online-20261224224500000',
      startedAt: '2026-12-24T22:45:00.000Z',
      leaseExpiresAt: '2026-12-24T23:16:20.830Z'
    },
    recoveryAlarm: {
      scheduledAt: '2026-12-24T23:16:20.830Z',
      alarmId: 'existing-recovery-alarm'
    }
  };
  repository.getHeartbeatState = async () => structuredClone(heartbeatState);
  let runtimeFactoryCalls = 0;
  const runtimeFactory = () => {
    runtimeFactoryCalls += 1;
    if (runtimeFactoryCalls === 1) throw new Error('reservation is not pending');
    return {
      repository,
      ports: { clock: { now: () => '2026-12-24T22:46:30.000Z' } }
    };
  };

  await assert.rejects(runResearchWorkflowInstance({
    event: {
      payload: {
        heartbeatId: 'rusty-online-20261224224500000',
        scheduledAt: '2026-12-24T22:45:00.000Z',
        workProfile: 'b',
        scopeId: 'rusty-online-20261224224500000'
      }
    },
    step,
    env: {},
    runtimeFactory
  }), /reservation is not pending/u);

  assert.equal(repository.events.length, 1);
  assert.equal(repository.events[0].type, 'error-detected');
  assert.equal(repository.events[0].details.workflow, true);
  assert.equal(repository.events[0].details.workflowStatus, 'errored');
  assert.equal(repository.events[0].details.leasePreserved, true);
  assert.equal(repository.events[0].details.recoveryAlarmState, 'present');
  assert.equal(repository.events[0].details.leaseExpiresAt, heartbeatState.activeRun.leaseExpiresAt);
  assert.equal(repository.reports.length, 1);
  assert.equal(repository.reports[0].status, 'failed');
  assert.equal(repository.reports[0].counts.errors, 1);
  assert.equal(repository.reports[0].proof.leasePreserved, true);
  assert.equal(repository.reports[0].proof.recoveryAlarmState, 'present');
  assert.doesNotMatch(JSON.stringify(repository.reports[0]), /reservation is not pending/u,
    'raw exception text must not be copied into durable D1 reporting');
  assert.deepEqual(await repository.getHeartbeatState(), heartbeatState,
    'failure reporting must not release or mutate the existing lease or recovery alarm');
  assert.ok(step.calls.some(call => call.name.endsWith(':failure-report')));
});

test('a stale-snapshot natural heartbeat completes one durable status-only Workflow step without constructing runtime', async () => {
  let runtimeFactoryCalls = 0;
  let callbackCalls = 0;
  let stepCalls = 0;
  let storedResult = null;
  const stepNames = [];
  const logs = [];
  const step = {
    async do(name, _options, callback) {
      stepCalls += 1;
      stepNames.push(name);
      if (storedResult) return storedResult;
      callbackCalls += 1;
      storedResult = await callback();
      return storedResult;
    }
  };
  const preflightD1Usage = {
    version: 1,
    rowsRead: 18,
    rowsWritten: 0,
    queryCount: 2,
    unknownMetadataCount: 0,
    status: 'complete'
  };
  const event = {
    payload: {
      heartbeatId,
      scheduledAt,
      workProfile: 'b',
      preflightD1Usage,
      d1WorkAdmission: {
        status: 'held',
        reason: 'd1-account-usage-snapshot-stale',
        errorCode: 'RST-RES-006',
        resumeCondition: 'fresh-account-wide-d1-snapshot'
      }
    }
  };
  const env = { RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true' };
  Object.defineProperty(env, 'DB', {
    get() { throw new Error('status-only Workflow must not access D1'); }
  });
  const input = {
    event,
    step,
    env,
    runtimeFactory: async () => {
      runtimeFactoryCalls += 1;
      throw new Error('status-only Workflow must not construct the runtime');
    },
    logger: { info(entry) { logs.push(entry); } }
  };

  const first = await runResearchWorkflowInstance(input);
  const replay = await runResearchWorkflowInstance(input);

  assert.equal(runtimeFactoryCalls, 0);
  assert.equal(stepCalls, 2);
  assert.equal(callbackCalls, 1, 'the durable status-only step callback runs once across replay');
  assert.deepEqual(stepNames, [
    'rusty-research:' + heartbeatId + ':status-only',
    'rusty-research:' + heartbeatId + ':status-only'
  ]);
  for (const outcome of [first, replay]) {
    assert.equal(outcome.status, 'completed-with-holds');
    assert.equal(outcome.heartbeatStatus, 'completed-with-holds');
    assert.equal(outcome.ran, true);
    assert.equal(outcome.statusOnly, true);
    assert.equal(outcome.workflowD1WorkStarted, false);
    assert.equal(outcome.publicActionsStarted, false);
    assert.equal(outcome.publicWrites, 0);
    assert.equal(outcome.heartbeatReportStatus, 'observability-only');
    assert.equal(outcome.heartbeatReportPersisted, false);
    assert.equal(outcome.reportDurability, 'cloudflare-worker-observability');
    assert.equal(outcome.resumeCondition, 'fresh-account-wide-d1-snapshot');
    assert.deepEqual(outcome.d1Usage, preflightD1Usage);
  }
  assert.equal(logs.length, 1, 'the durable status-only step emits its Observability record once across replay');
  assert.equal(logs[0].event, 'rusty-heartbeat-status-only-completed');
  assert.equal(logs[0].ran, true);
  assert.equal(logs[0].status, 'completed-with-holds');
  assert.equal(logs[0].publicWrites, 0);
  assert.equal(logs[0].d1RowsRead, 18);
  assert.equal(logs[0].d1RowsWritten, 0);
});

test('funded status-report pool writes one durable D1 report and does not repeat it on Workflow replay', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-01T12:15:00.000Z') });
  t.after(() => t.mock.timers.reset());
  const reportScheduledAt = '2027-01-01T12:15:00.000Z';
  const reportHeartbeatId = 'rusty-online-20270101121500000';
  const reportDay = '2027-01-01';
  const state = createInitialD1DailyGovernorState(reportDay, '2027-01-01T00:00:00.000Z');
  state.statusReportPool = {
    version: 1,
    dayUtc: reportDay,
    status: 'active',
    reservedRowsRead: 10_800,
    reservedRowsWritten: 1_104,
    claims: [],
    createdAt: '2027-01-01T00:00:00.000Z',
    expiresAt: '2027-01-02T00:00:00.000Z'
  };
  const records = new Map();
  const key = (type, id) => type + ':' + id;
  records.set(key('d1_daily_governor', reportDay), {
    record_type: 'd1_daily_governor',
    record_id: reportDay,
    payload_json: JSON.stringify(state),
    created_at: state.createdAt,
    updated_at: state.updatedAt
  });
  const reports = new Map();
  let readCalls = 0;
  let updateCalls = 0;
  let reportCalls = 0;
  const database = {
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async all() {
          if (sql.includes('RETURNING payload_json')) {
            reportCalls += 1;
            const payloadJson = values[4];
            reports.set(values[1], payloadJson);
            return {
              results: [{ payload_json: payloadJson }],
              meta: { rows_read: 1, rows_written: 5, changes: 1 }
            };
          }
          if (sql.startsWith('SELECT')) {
            readCalls += 1;
            const ids = [
              key(values[0], values[1]),
              key(values[2], values[3]),
              key(values[4], values[5])
            ];
            return {
              results: ids.map(id => records.get(id)).filter(Boolean),
              meta: { rows_read: 3, rows_written: 0 }
            };
          }
          throw new Error('unexpected status-report D1 all() query');
        },
        async run() {
          if (!sql.startsWith('UPDATE')) throw new Error('unexpected status-report D1 run() query');
          updateCalls += 1;
          const recordType = values[2];
          const recordId = values[3];
          const recordKey = key(recordType, recordId);
          const existing = records.get(recordKey);
          if (!existing || existing.payload_json !== values[4]) {
            return { meta: { changes: 0, rows_read: 1, rows_written: 0 } };
          }
          records.set(recordKey, {
            ...existing,
            updated_at: values[0],
            payload_json: values[1]
          });
          return { meta: { changes: 1, rows_read: 1, rows_written: 1 } };
        }
      };
    }
  };
  const preflightD1Usage = {
    version: 1,
    rowsRead: 18,
    rowsWritten: 0,
    queryCount: 2,
    unknownMetadataCount: 0,
    status: 'complete'
  };
  const event = {
    payload: {
      heartbeatId: reportHeartbeatId,
      scheduledAt: reportScheduledAt,
      workProfile: 'a',
      preflightD1Usage,
      d1WorkAdmission: {
        status: 'held',
        reason: 'd1-account-usage-snapshot-stale',
        errorCode: 'RST-RES-006',
        resumeCondition: 'fresh-account-wide-d1-snapshot'
      },
      d1ReportPoolAdmission: {
        status: 'available',
        poolId: 'daily-status-report-v1',
        dayUtc: reportDay,
        heartbeatId: reportHeartbeatId,
        slotIndex: 24,
        reservedRowsRead: 225,
        reservedRowsWritten: 23,
        expiresAt: '2027-01-02T00:00:00.000Z'
      }
    }
  };
  let callbackCalls = 0;
  let storedResult = null;
  const step = {
    async do(_name, _options, callback) {
      if (storedResult) return storedResult;
      callbackCalls += 1;
      storedResult = await callback();
      return storedResult;
    }
  };
  const logs = [];
  const input = {
    event,
    step,
    env: { RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true', DB: database },
    runtimeFactory: async () => { throw new Error('status-only Workflow must not construct business runtime'); },
    logger: { info(entry) { logs.push(entry); } },
      };

  const first = await runResearchWorkflowInstance(input);
  const replay = await runResearchWorkflowInstance(input);

  assert.equal(callbackCalls, 1);
  assert.equal(readCalls, 1);
  assert.equal(updateCalls, 1);
  assert.equal(reportCalls, 1);
  assert.equal(reports.size, 1);
  const savedReport = JSON.parse(reports.get(reportHeartbeatId));
  assert.equal(savedReport.status, 'completed-with-holds');
  assert.equal(savedReport.reportType, 'status-only');
  assert.equal(savedReport.statusReportPool.rowsRead, 25);
  assert.equal(savedReport.statusReportPool.rowsWritten, 11);
  assert.equal(records.get(key('d1_daily_governor', reportDay)).payload_json.length > 0, true);
  for (const outcome of [first, replay]) {
    assert.equal(outcome.status, 'completed-with-holds');
    assert.equal(outcome.heartbeatReportPersisted, true);
    assert.equal(outcome.heartbeatReportStatus, 'persisted');
    assert.equal(outcome.reportDurability, 'd1-status-report');
    assert.equal(outcome.statusReportPoolStatus, 'saved');
    assert.equal(outcome.statusReportPoolUsage.status, 'complete');
    assert.equal(outcome.statusReportPoolUsage.rowsRead, 5);
    assert.equal(outcome.statusReportPoolUsage.rowsWritten, 6);
    assert.equal(outcome.workflowD1WorkStarted, false);
    assert.equal(outcome.publicActionsStarted, false);
    assert.equal(outcome.publicWrites, 0);
  }
  assert.equal(logs.length, 1);
  assert.equal(logs[0].heartbeatReportPersisted, true);
  assert.equal(logs[0].statusReportRowsRead, 5);
  assert.equal(logs[0].statusReportRowsWritten, 6);
});

test('a pre-execution D1 budget denial is saved as a resumable hold without zeroing public-write evidence', async () => {
  const calls = runtimeFactoryCalls();
  const stepCalls = [];
  const pendingCompletion = {
    finishedAt: '2026-12-21T20:45:10.000Z',
    finalStatus: 'partial',
    completionReason: 'public-action-awaiting-readback',
    deadlineReached: false
  };
  const step = {
    async do(name, _options, callback) {
      stepCalls.push(name);
      if (name.endsWith(':initialize')) {
        const persisted = await callback();
        const initial = persisted.value;
        const actionEnvelope = advanceHeartbeatWorkflowEnvelope(initial.envelope, {
          phase: 'public-write',
          workUnit: { kind: 'public-action', recordId: 'action-pending' },
          subrequestBudgetSnapshot: initial.envelope.subrequestBudgetSnapshot
        });
        const publicActionsLane = actionEnvelope.subrequestBudgetSnapshot.lanes['public-actions'];
        const afterPublicWriteBudget = {
          ...actionEnvelope.subrequestBudgetSnapshot,
          lanes: {
            ...actionEnvelope.subrequestBudgetSnapshot.lanes,
            'public-actions': {
              ...publicActionsLane,
              used: publicActionsLane.used + 1,
              remaining: publicActionsLane.remaining - 1
            }
          }
        };
        const envelope = advanceHeartbeatWorkflowEnvelope(actionEnvelope, {
          phase: 'public-readback',
          workUnit: { kind: 'public-readback', recordId: 'action-pending' },
          completedWorkUnit: true,
          publicWrites: 1,
          lastPublicWriteAt: '2026-12-21T20:45:10.000Z',
          subrequestBudgetSnapshot: afterPublicWriteBudget
        });
        return {
          ...persisted,
          value: {
            ...initial,
            envelope,
            pendingHeartbeatCompletion: pendingCompletion,
            heartbeatState: {
              activeRun: {
                runId: heartbeatId,
                startedAt: scheduledAt,
                leaseExpiresAt: '2026-12-21T21:45:00.000Z'
              }
            }
          }
        };
      }
      if (name.endsWith(':budget-hold-report')) return callback();
      const error = Object.assign(new Error('budget held before callback'), {
        code: 'd1-governor-step-read-budget-exhausted'
      });
      Object.defineProperty(error, 'd1PreExecutionHold', {
        value: { version: 1, reason: error.code, stepName: name, stepClass: 'work-unit' }
      });
      throw error;
    }
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: calls.factory
  });

  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.heartbeatReportStatus, 'completed-with-holds');
  assert.equal(outcome.d1GovernorStatus, 'not-required');
  assert.equal(outcome.publicActionWrites, 1);
  assert.equal(outcome.publicActionStatus, 'readback-recovery-pending');
  assert.equal(outcome.publicActionReadbackStatus, 'readback-recovery-pending');
  assert.equal(outcome.pendingHeartbeatCompletion, null,
    'a budget hold must not complete a heartbeat with unresolved public readback');
  assert.ok(stepCalls.some(name => name.endsWith(':budget-hold-report')));
  assert.equal(stepCalls.some(name => name.endsWith(':failure-report')), false);
  const reportEvent = calls.repository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.equal(reportEvent.details.reportStatus, 'completed-with-holds');
  assert.equal(reportEvent.details.publicWrites, 1);
  assert.equal(reportEvent.details.workflowSummary.publicWrites, 1);
  assert.ok(calls.repository.reports[0].stillWaiting.some(item =>
    item.includes('d1-governor-step-read-budget-exhausted')));
});

test('a D1 budget hold with no public write releases the partial lease for the next natural heartbeat', async () => {
  const calls = runtimeFactoryCalls();
  const heartbeatState = {
    activeRun: {
      runId: heartbeatId,
      startedAt: scheduledAt,
      leaseExpiresAt: '2026-12-21T21:45:00.000Z'
    },
    nextHeartbeatAt: null
  };
  calls.repository.getHeartbeatState = async () => structuredClone(heartbeatState);
  const runtimeFactory = (_env, options) => {
    const runtime = calls.factory(_env, options);
    runtime.ports.storage.completeHeartbeat = async (runId, finishedAt, outcome, _nextAt, statePatch) => {
      assert.equal(runId, heartbeatId);
      Object.assign(heartbeatState, structuredClone(statePatch));
      heartbeatState.activeRun = null;
      heartbeatState.lastRun = {
        runId,
        status: outcome.status,
        finishedAt,
        reason: outcome.reason
      };
      return heartbeatState.lastRun;
    };
    return runtime;
  };
  const step = {
    async do(name, _options, callback) {
      if (name.endsWith(':initialize') || name.endsWith(':budget-hold-report')) return callback();
      const error = Object.assign(new Error('budget held before callback'), {
        code: 'd1-governor-step-read-budget-exhausted'
      });
      Object.defineProperty(error, 'd1PreExecutionHold', {
        value: { version: 1, reason: error.code, stepName: name, stepClass: 'work-unit' }
      });
      throw error;
    }
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory
  });

  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.heartbeatReportStatus, 'completed-with-holds');
  assert.equal(outcome.heartbeatCompletionStatus, 'completed');
  assert.equal(outcome.publicActionWrites, 0);
  assert.equal(heartbeatState.activeRun, null,
    'when no public write is outstanding, the partial lease is safely released');
  assert.equal(heartbeatState.lastRun.status, 'partial');
  assert.equal(calls.repository.reports[0].status, 'completed-with-holds');
  const reportEvent = calls.repository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.equal(reportEvent.details.publicWrites, 0);
});

test('a Workflow exception does not write a failure report after its exact heartbeat lease expires', async () => {
  const step = durableStepStore();
  const repository = createHeartbeatReportRepository();
  const heartbeatState = {
    activeRun: {
      runId: 'rusty-online-20261224224500000',
      startedAt: '2026-12-24T22:45:00.000Z',
      leaseExpiresAt: '2026-12-24T22:46:20.000Z'
    },
    recoveryAlarm: {
      scheduledAt: '2026-12-24T22:46:20.000Z',
      alarmId: 'existing-recovery-alarm'
    }
  };
  repository.getHeartbeatState = async () => structuredClone(heartbeatState);
  let runtimeFactoryCalls = 0;
  const runtimeFactory = () => {
    runtimeFactoryCalls += 1;
    if (runtimeFactoryCalls === 1) throw new Error('reservation is not pending');
    return {
      repository,
      ports: { clock: { now: () => '2026-12-24T22:46:30.000Z' } }
    };
  };

  await assert.rejects(runResearchWorkflowInstance({
    event: {
      payload: {
        heartbeatId: 'rusty-online-20261224224500000',
        scheduledAt: '2026-12-24T22:45:00.000Z',
        workProfile: 'b',
        scopeId: 'rusty-online-20261224224500000'
      }
    },
    step,
    env: {},
    runtimeFactory
  }), /reservation is not pending/u);

  assert.equal(repository.events.length, 0);
  assert.equal(repository.reports.length, 0);
  assert.deepEqual(await repository.getHeartbeatState(), heartbeatState,
    'an expired lease and its recovery alarm must remain untouched');
});

test('safe-work-pending public action work does not starve independent research', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const researchCalls = { count: 0 };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: 'rusty-online-20261221201500000', scheduledAt: '2026-12-21T20:15:00.000Z', workProfile: 'a' } },
    step,
    env: {},
    runtimeFactory: publicActionReadyRuntimeFactory(runtime, researchCalls),
    publicActionPreparationStep: async ({ envelope }) => ({
      status: 'safe-work-pending',
      envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'research-discovery',
        workUnit: null,
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      }),
      heartbeatState: null,
      pendingHeartbeatCompletion: null,
      publicWrites: 0
    })
  });

  assert.equal(outcome.publicActionStatus, 'safe-work-pending');
  assert.ok(researchCalls.count > 0, 'research selection must still run after a held public action');
  assert.equal(outcome.envelope.phase, 'complete');
});

test('a public-action readback lease outage does not starve independent research', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const researchCalls = { count: 0 };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: 'rusty-online-20261221201500000', scheduledAt: '2026-12-21T20:15:00.000Z', workProfile: 'a' } },
    step,
    env: {},
    runtimeFactory: publicActionReadyRuntimeFactory(runtime, researchCalls),
    publicActionPreparationStep: async ({ envelope }) => ({
      status: 'readback-recovery-pending',
      actionId: 'held-thread-action',
      job: { id: 'held-thread-action', kind: 'thread-participation', state: 'deferred' },
      readbackOnlyRecovery: true,
      publicReadback: 'unavailable',
      envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'public-readback',
        workUnit: { kind: 'public-readback', recordId: 'held-thread-action' },
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      }),
      heartbeatState: null,
      pendingHeartbeatCompletion: null,
      publicWrites: 0
    }),
    publicActionReadbackStep: async ({ envelope }) => ({
      status: 'readback-recovery-lease-unavailable',
      actionId: 'held-thread-action',
      job: { id: 'held-thread-action', kind: 'thread-participation', state: 'held' },
      publicReadback: 'unavailable',
      publicVerificationStatus: 'unknown',
      publicReadbackEvidence: {
        available: false,
        visible: false,
        verificationStatus: 'unknown',
        evidence: 'readback-recovery-lease-unavailable'
      },
      readbackOnlyRecovery: true,
      envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'research-discovery',
        workUnit: null,
        completedWorkUnit: true,
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      }),
      heartbeatState: null,
      pendingHeartbeatCompletion: null,
      publicWrites: 0
    })
  });

  assert.equal(outcome.publicActionStatus, 'readback-recovery-pending');
  assert.equal(outcome.publicActionReadbackStatus, 'readback-recovery-lease-unavailable');
  assert.ok(researchCalls.count > 0, 'research selection must still run after a readback lease outage');
  assert.equal(outcome.envelope.phase, 'complete');
  const reportEvent = runtime.reportRepository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.equal(reportEvent.details.publicActionEvent.type, 'public-action-readback-updated');
  assert.equal(reportEvent.details.publicActionEvent.details.attempted, false);
  assert.equal(runtime.reportRepository.events.some(event => event.type === 'public-action-readback-updated'), false,
    'readback evidence must be folded into the existing report write, not a second D1 event write');
  assert.equal(runtime.reportRepository.reports[0].publicActionReadbacks.length, 1);
  assert.equal(runtime.reportRepository.reports[0].publicActionReadbacks[0].actionId, 'held-thread-action');
});


test('Profile B continues after an accepted but unverified write without a completion receipt while its exact lease remains owned', async () => {
  const step = durableStepStore();
  const sleeps = [];
  step.sleep = async (name, duration) => { sleeps.push({ name, duration }); };
  const runtime = runtimeFactoryCalls();
  const completedHeartbeatStates = [];
  const researchCalls = { count: 0 };
  const runId = 'rusty-online-20261226144500000';
  const slot = '2026-12-26T14:45:00.000Z';
  const leaseExpiresAt = '2099-12-31T23:59:59.000Z';
  const activeRun = { runId, startedAt: slot, leaseExpiresAt };
  const profileCheckSummary = { available: true, checkedAt: slot, wakeSlot: slot };
  const secondCompletion = {
    finishedAt: '2026-12-26T14:47:51.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const firstActionId = 'thread-participation:accepted-unverified';
  const secondActionId = 'thread-participation:independent-follow-on';
  const firstWriteAt = '2026-12-26T14:47:30.000Z';
  const secondWriteAt = '2026-12-26T14:47:51.000Z';
  let preparationCalls = 0;
  let readbackCalls = 0;
  const baseRuntimeFactory = publicActionReadyRuntimeFactory(runtime, researchCalls);
  const runtimeFactory = (env, options) => {
    const instance = baseRuntimeFactory(env, options);
    instance.repository.getHeartbeatState = async () => ({
      activeRun,
      nextHeartbeatAt: null,
      lastPublicWriteAt: firstWriteAt,
      commentActionsByHeartbeat: { heartbeatId: runId, count: 0 },
      notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: 0 }
    });
    instance.ports.storage = {
      ...(instance.ports.storage ?? {}),
      completeHeartbeat: async (completedRunId, finishedAt, outcome, nextHeartbeatAt, statePatch) => {
        completedHeartbeatStates.push(structuredClone(statePatch));
        return { runId: completedRunId, finishedAt, status: outcome.status };
      }
    };
    return instance;
  };
  const publicEvidence = remoteId => ({
    available: true,
    visible: true,
    authoritative: true,
    found: true,
    verified: false,
    remoteId,
    commentId: remoteId,
    threadListed: true,
    verificationStatus: 'pending',
    renderedVerificationStatus: 'unknown',
    renderedBadgeEvidence: { source: 'public-post-page-html', found: false, verified: false }
  });
  const advancePublicWrite = (envelope, actionId, writtenAt) => {
    const active = advanceHeartbeatWorkflowEnvelope(envelope, {
      phase: 'public-write',
      workUnit: { kind: 'public-action', recordId: actionId },
      subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
    });
    const lane = active.subrequestBudgetSnapshot.lanes['public-actions'];
    const afterWrite = {
      ...active.subrequestBudgetSnapshot,
      lanes: {
        ...active.subrequestBudgetSnapshot.lanes,
        'public-actions': { ...lane, used: lane.used + 1, remaining: lane.remaining - 1 }
      }
    };
    return advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      completedWorkUnit: true,
      publicWrites: active.publicWrites + 1,
      lastPublicWriteAt: writtenAt,
      subrequestBudgetSnapshot: afterWrite
    });
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: runId, scheduledAt: slot, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory,
    publicActionPreparationStep: async ({
      envelope, leaseContinuation, profileCheckSummary: reusedProfileCheck,
      commentOnlyContinuation, workflowHeartbeatState
    }) => {
      const previousCommentCount = workflowHeartbeatState?.commentActionsByHeartbeat?.heartbeatId === runId
        ? workflowHeartbeatState.commentActionsByHeartbeat.count : 0;
      const previousNotificationReplyCount = workflowHeartbeatState?.notificationReplyActionsByHeartbeat?.heartbeatId === runId
        ? workflowHeartbeatState.notificationReplyActionsByHeartbeat.count : 0;
      preparationCalls += 1;
      if (preparationCalls === 1) {
        assert.equal(leaseContinuation, undefined);
        assert.equal(commentOnlyContinuation, undefined);
        return {
          status: 'submitted',
          job: { id: firstActionId, kind: 'thread-participation', state: 'held' },
          actionId: firstActionId,
          readbackOnlyRecovery: false,
          transportOutcome: 'accepted',
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicReadbackEvidence: publicEvidence('remote-accepted-unverified'),
          publicWrites: 1,
          pendingHeartbeatCompletion: null,
          heartbeatState: {
            activeRun,
            lastPublicWriteAt: firstWriteAt,
            commentActionsByHeartbeat: { heartbeatId: runId, count: previousCommentCount + 1 },
            notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: previousNotificationReplyCount }
          },
          profileCheckSummary,
          envelope: advancePublicWrite(envelope, firstActionId, firstWriteAt)
        };
      }

      assert.ok(researchCalls.count > 0, 'the independent pass must follow protected research');
      assert.equal(previousCommentCount, 1, 'the next continuation must receive the first comment counter');
      assert.deepEqual(leaseContinuation, { runId, startedAt: slot, leaseExpiresAt });
      assert.equal(commentOnlyContinuation, true);
      assert.deepEqual(reusedProfileCheck, profileCheckSummary);
      assert.equal(envelope.phase, 'public-write');
      assert.equal(envelope.publicWrites, 1);
      assert.equal(sleeps.length, 1);
      assert.equal(sleeps[0].duration, '21 seconds');
      return {
        status: 'submitted',
        job: { id: secondActionId, kind: 'thread-participation', state: 'completed' },
        actionId: secondActionId,
        readbackOnlyRecovery: false,
        transportOutcome: 'accepted',
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicReadbackEvidence: publicEvidence('remote-independent-follow-on'),
        publicWrites: 1,
        pendingHeartbeatCompletion: secondCompletion,
        heartbeatState: {
          activeRun,
          lastPublicWriteAt: secondWriteAt,
          commentActionsByHeartbeat: { heartbeatId: runId, count: previousCommentCount + 1 },
          notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: previousNotificationReplyCount }
        },
        profileCheckSummary,
        envelope: advancePublicWrite(envelope, secondActionId, secondWriteAt)
      };
    },
    publicActionReadbackStep: async ({ envelope, heartbeatState, pendingHeartbeatCompletion }) => {
      readbackCalls += 1;
      assert.equal(heartbeatState.activeRun.runId, runId);
      const first = readbackCalls === 1;
      assert.equal(pendingHeartbeatCompletion, first ? null : secondCompletion);
      const actionId = first ? firstActionId : secondActionId;
      return {
        status: 'visible-unverified',
        actionId,
        job: { id: actionId, kind: 'thread-participation', state: first ? 'held' : 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'pending',
        publicReadbackEvidence: publicEvidence(first ? 'remote-accepted-unverified' : 'remote-independent-follow-on'),
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
    }
  });

  assert.equal(preparationCalls, 2);
  assert.equal(readbackCalls, 2);
  assert.equal(outcome.publicActionWrites, 2);
  assert.deepEqual(outcome.publicActionJobIds, [firstActionId, secondActionId]);
  assert.equal(outcome.envelope.publicWrites, 2);
  assert.equal(outcome.pendingHeartbeatCompletion.finishedAt, secondCompletion.finishedAt);
  assert.equal(outcome.heartbeatCompletionStatus, 'completed');
  assert.equal(completedHeartbeatStates.length, 1);
  assert.equal(completedHeartbeatStates[0].commentActionsByHeartbeat.count, 2,
    'both distinct thread comments across continuations must be accumulated in the durable heartbeat counter');
  assert.equal(completedHeartbeatStates[0].notificationReplyActionsByHeartbeat.count, 0);
  assert.ok(outcome.envelope.stepCount <= 48, 'the second pass remains within the existing heartbeat step ceiling');
});

test('Profile B makes a comment-only continuation after its first public write with the full 21-second gap', async () => {
  const step = durableStepStore();
  const sleeps = [];
  step.sleep = async (name, duration) => { sleeps.push({ name, duration }); };
  const runtime = runtimeFactoryCalls();
  const completedHeartbeatStates = [];
  const researchCalls = { count: 0 };
  const runId = 'rusty-online-20261226134500000';
  const slot = '2026-12-26T13:45:00.000Z';
  const leaseExpiresAt = '2026-12-26T14:45:00.000Z';
  const activeRun = { runId, startedAt: slot, leaseExpiresAt };
  const profileCheckSummary = { available: true, checkedAt: slot, wakeSlot: slot };
  const firstCompletion = {
    finishedAt: '2026-12-26T13:47:40.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const secondCompletion = {
    finishedAt: '2026-12-26T13:48:10.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const firstActionId = 'notification-reply:first-comment';
  const secondActionId = 'thread-participation:second-comment';
  const firstWriteAt = '2026-12-26T13:47:30.000Z';
  const secondWriteAt = '2026-12-26T13:47:51.000Z';
  let preparationCalls = 0;
  let readbackCalls = 0;
  const baseRuntimeFactory = publicActionReadyRuntimeFactory(runtime, researchCalls);
  const runtimeFactory = (env, options) => {
    const instance = baseRuntimeFactory(env, options);
    instance.repository.getHeartbeatState = async () => ({
      activeRun,
      nextHeartbeatAt: null,
      lastPublicWriteAt: firstWriteAt,
      commentActionsByHeartbeat: { heartbeatId: runId, count: 0 },
      notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: 0 }
    });
    instance.ports.storage = {
      ...(instance.ports.storage ?? {}),
      completeHeartbeat: async (completedRunId, finishedAt, outcome, nextHeartbeatAt, statePatch) => {
        completedHeartbeatStates.push(structuredClone(statePatch));
        return { runId: completedRunId, finishedAt, status: outcome.status };
      }
    };
    return instance;
  };
  const publicEvidence = (remoteId) => ({
    available: true,
    visible: true,
    authoritative: true,
    found: true,
    verified: false,
    remoteId,
    commentId: remoteId,
    threadListed: true,
    verificationStatus: 'pending',
    renderedVerificationStatus: 'unknown',
    renderedBadgeEvidence: { source: 'public-post-page-html', found: false, verified: false }
  });
  const advancePublicWrite = (envelope, actionId, writtenAt) => {
    const active = advanceHeartbeatWorkflowEnvelope(envelope, {
      phase: 'public-write',
      workUnit: { kind: 'public-action', recordId: actionId },
      subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
    });
    const lane = active.subrequestBudgetSnapshot.lanes['public-actions'];
    const afterWrite = {
      ...active.subrequestBudgetSnapshot,
      lanes: {
        ...active.subrequestBudgetSnapshot.lanes,
        'public-actions': { ...lane, used: lane.used + 1, remaining: lane.remaining - 1 }
      }
    };
    return advanceHeartbeatWorkflowEnvelope(active, {
      phase: 'public-readback',
      workUnit: { kind: 'public-readback', recordId: actionId },
      completedWorkUnit: true,
      publicWrites: active.publicWrites + 1,
      lastPublicWriteAt: writtenAt,
      subrequestBudgetSnapshot: afterWrite
    });
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: runId, scheduledAt: slot, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory,
    publicActionPreparationStep: async ({
      envelope, leaseContinuation, profileCheckSummary: reusedProfileCheck,
      commentOnlyContinuation, workflowHeartbeatState
    }) => {
      const previousCommentCount = workflowHeartbeatState?.commentActionsByHeartbeat?.heartbeatId === runId
        ? workflowHeartbeatState.commentActionsByHeartbeat.count : 0;
      const previousNotificationReplyCount = workflowHeartbeatState?.notificationReplyActionsByHeartbeat?.heartbeatId === runId
        ? workflowHeartbeatState.notificationReplyActionsByHeartbeat.count : 0;
      preparationCalls += 1;
      if (preparationCalls === 1) {
        assert.equal(leaseContinuation, undefined);
        assert.equal(commentOnlyContinuation, undefined);
        return {
          status: 'submitted',
          job: { id: firstActionId, kind: 'notification-reply', state: 'completed' },
          actionId: firstActionId,
          readbackOnlyRecovery: false,
          transportOutcome: 'accepted',
          resolution: { state: 'visible', retryable: false, reason: 'public-thread-listing-confirmed' },
          publicReadback: 'visible',
          publicReadbackEvidence: publicEvidence('remote-first-comment'),
          publicWrites: 1,
          pendingHeartbeatCompletion: firstCompletion,
          heartbeatState: {
            activeRun,
            lastPublicWriteAt: firstWriteAt,
            commentActionsByHeartbeat: { heartbeatId: runId, count: previousCommentCount },
            notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: previousNotificationReplyCount + 1 }
          },
          profileCheckSummary,
          envelope: advancePublicWrite(envelope, firstActionId, firstWriteAt)
        };
      }

      assert.ok(researchCalls.count > 0, 'the second pass must follow protected research');
      assert.equal(previousNotificationReplyCount, 1, 'the next continuation must receive the earlier notification reply count');
      assert.equal(previousCommentCount, 0);
      assert.deepEqual(leaseContinuation, { runId, startedAt: slot, leaseExpiresAt });
      assert.equal(commentOnlyContinuation, true);
      assert.deepEqual(reusedProfileCheck, profileCheckSummary);
      assert.equal(envelope.phase, 'public-write');
      assert.equal(envelope.publicWrites, 1);
      assert.equal(sleeps.length, 1);
      assert.equal(sleeps[0].duration, '11 seconds');
      return {
        status: 'submitted',
        job: { id: secondActionId, kind: 'thread-participation', state: 'completed' },
        actionId: secondActionId,
        readbackOnlyRecovery: false,
        transportOutcome: 'accepted',
        resolution: { state: 'visible', retryable: false, reason: 'public-thread-listing-confirmed' },
        publicReadback: 'visible',
        publicReadbackEvidence: publicEvidence('remote-second-comment'),
        publicWrites: 1,
        pendingHeartbeatCompletion: secondCompletion,
        heartbeatState: {
          activeRun,
          lastPublicWriteAt: secondWriteAt,
          commentActionsByHeartbeat: { heartbeatId: runId, count: previousCommentCount + 1 },
          notificationReplyActionsByHeartbeat: { heartbeatId: runId, count: previousNotificationReplyCount }
        },
        profileCheckSummary,
        envelope: advancePublicWrite(envelope, secondActionId, secondWriteAt)
      };
    },
    publicActionReadbackStep: async ({ envelope, heartbeatState, pendingHeartbeatCompletion }) => {
      readbackCalls += 1;
      assert.equal(heartbeatState.activeRun.runId, runId);
      const first = readbackCalls === 1;
      assert.equal(pendingHeartbeatCompletion.finishedAt,
        first ? firstCompletion.finishedAt : secondCompletion.finishedAt);
      const actionId = first ? firstActionId : secondActionId;
      return {
        status: 'visible',
        actionId,
        job: { id: actionId, kind: first ? 'notification-reply' : 'thread-participation', state: 'completed' },
        resolution: { state: 'visible', retryable: false, reason: 'public-thread-listing-confirmed' },
        publicReadback: 'visible',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: publicEvidence(first ? 'remote-first-comment' : 'remote-second-comment'),
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
    }
  });

  assert.equal(preparationCalls, 2);
  assert.equal(readbackCalls, 2);
  assert.equal(sleeps.length, 1);
  assert.equal(sleeps[0].name, 'public-action-minimum-gap:' + runId + ':1');
  assert.equal(outcome.publicActionWrites, 2);
  assert.deepEqual(outcome.publicActionJobIds, [firstActionId, secondActionId]);
  assert.equal(outcome.publicActionEvidenceHistory.length, 2);
  assert.equal(outcome.publicActionEvidenceHistory[0].publicReadbackStatus, 'visible');
  assert.equal(outcome.publicActionEvidenceHistory[1].jobId, secondActionId);
  const reportEvent = runtime.reportRepository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.deepEqual(reportEvent.details.publicActionEvents.map(event => event.details.actionId),
    [firstActionId, secondActionId],
    'the durable report event must retain every public action in the heartbeat, not only the last continuation');
  const report = runtime.reportRepository.reports[0];
  assert.equal(report.counts.publicActionsAttempted, 2);
  assert.equal(report.counts.publicActionsVisible, 2);
  assert.equal(report.visibleButUnverifiedActions.length, 2,
    'both publicly listed comments remain published while their separate badge metadata is unverified');
  assert.equal(outcome.pendingHeartbeatCompletion.finishedAt, secondCompletion.finishedAt);
  assert.equal(outcome.heartbeatCompletionStatus, 'completed');
  assert.equal(completedHeartbeatStates.length, 1);
  assert.equal(completedHeartbeatStates[0].commentActionsByHeartbeat.count, 1);
  assert.equal(completedHeartbeatStates[0].notificationReplyActionsByHeartbeat.count, 1,
    'notification reply and comment counters from separate continuations must both survive finalization');
  assert.equal(outcome.envelope.publicWrites, 2);
  assert.ok(outcome.envelope.stepCount <= 48, 'the durable sleep remains inside the existing heartbeat step ceiling');
  assert.equal(outcome.envelope.phase, 'complete');
});

test('Profile A continues public actions after readback-only thread recovery and research queueing', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const researchCalls = { count: 0 };
  const runId = 'rusty-online-20261221201500000';
  const slot = '2026-12-21T20:15:00.000Z';
  const leaseExpiresAt = '2026-12-21T21:15:00.000Z';
  const activeRun = { runId, startedAt: slot, leaseExpiresAt };
  const profileCheckSummary = { available: true, checkedAt: slot, wakeSlot: slot };
  const firstCompletion = {
    finishedAt: '2026-12-21T20:15:20.000Z',
    finalStatus: 'deferred',
    completionReason: 'public-action-readback-recovered',
    deadlineReached: false
  };
  const secondCompletion = {
    finishedAt: '2026-12-21T20:16:40.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const thirdCompletion = {
    finishedAt: '2026-12-21T20:17:20.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const oldActionId = 'thread-d19a2db5-6a7a-4e0f-ba25-09d636e2286c';
  const newActionId = 'thread-participation:new-after-research';
  const secondNewActionId = 'thread-participation:second-after-research';
  let preparationCalls = 0;
  let readbackCalls = 0;
  const baseRuntimeFactory = publicActionReadyRuntimeFactory(runtime, researchCalls);
  const runtimeFactory = (env, options) => {
    const instance = baseRuntimeFactory(env, options);
    instance.repository.getHeartbeatState = async () => ({
      activeRun,
      nextHeartbeatAt: null,
      lastPublicWriteAt: null
    });
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: runId, scheduledAt: slot, workProfile: 'a' } },
    step,
    env: {},
    runtimeFactory,
    publicActionPreparationStep: async ({ envelope, leaseContinuation, profileCheckSummary: reusedProfileCheck, commentOnlyContinuation }) => {
      preparationCalls += 1;
      if (preparationCalls === 1) {
        assert.equal(leaseContinuation, undefined);
        const nextEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'public-readback',
          workUnit: { kind: 'public-readback', recordId: oldActionId },
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        });
        return {
          status: 'readback-recovery-pending',
          job: { id: oldActionId, kind: 'thread-participation', state: 'held' },
          actionId: oldActionId,
          readbackOnlyRecovery: true,
          transportOutcome: 'accepted',
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicReadbackEvidence: {
            available: true, visible: true, verified: false,
            remoteId: 'remote-old-thread-comment', commentId: 'remote-old-thread-comment',
            threadListed: true, renderedVerificationStatus: 'unknown'
          },
          receipt: {
            transportOutcome: 'accepted',
            submissionResult: { accepted: true, remoteId: 'remote-old-thread-comment', remoteKind: 'comment' }
          },
          readbackRecoveries: [{
            jobId: oldActionId,
            kind: 'thread-participation',
            jobState: 'held',
            publicReadback: 'visible-unverified',
            publicVerificationStatus: 'unknown',
            resolution: { state: 'uncertain' },
            publicReadbackEvidence: {
              available: true,
              visible: true,
              verified: false,
              remoteId: 'remote-old-thread-comment',
              commentId: 'remote-old-thread-comment',
              threadListed: true,
              renderedVerificationStatus: 'unknown'
            }
          }],
          publicWrites: 0,
          pendingHeartbeatCompletion: null,
          heartbeatState: { activeRun },
          profileCheckSummary,
          envelope: nextEnvelope
        };
      }

      if (preparationCalls === 3) {
        assert.ok(researchCalls.count > 0, 'the third public-action pass must run after research');
        assert.deepEqual(leaseContinuation, {
          runId,
          startedAt: slot,
          leaseExpiresAt
        });
        assert.equal(commentOnlyContinuation, true);
        assert.deepEqual(reusedProfileCheck, profileCheckSummary);
        assert.equal(envelope.phase, 'public-write');
        assert.equal(envelope.publicWrites, 1);
        return createSubmittedContinuationOutcome({
          envelope,
          actionId: secondNewActionId,
          jobKind: 'thread-participation',
          writtenAt: '2026-12-21T20:17:00.000Z',
          completion: thirdCompletion,
          activeRun,
          profileCheckSummary
        });
      }

      assert.ok(researchCalls.count > 0, 'the second public-action pass must run after research');
      assert.deepEqual(leaseContinuation, {
        runId,
        startedAt: slot,
        leaseExpiresAt
      });
      assert.deepEqual(reusedProfileCheck, profileCheckSummary);
      assert.equal(envelope.phase, 'public-write');
      const activeActionEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'public-write',
        workUnit: { kind: 'public-action', recordId: newActionId },
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      });
      const publicActionsLane = activeActionEnvelope.subrequestBudgetSnapshot.lanes['public-actions'];
      const snapshotAfterWrite = {
        ...activeActionEnvelope.subrequestBudgetSnapshot,
        lanes: {
          ...activeActionEnvelope.subrequestBudgetSnapshot.lanes,
          'public-actions': {
            ...publicActionsLane,
            used: publicActionsLane.used + 1,
            remaining: publicActionsLane.remaining - 1
          }
        }
      };
      const nextEnvelope = advanceHeartbeatWorkflowEnvelope(activeActionEnvelope, {
        phase: 'public-readback',
        workUnit: { kind: 'public-readback', recordId: newActionId },
        completedWorkUnit: true,
        publicWrites: activeActionEnvelope.publicWrites + 1,
        lastPublicWriteAt: '2026-12-21T20:16:10.000Z',
        subrequestBudgetSnapshot: snapshotAfterWrite
      });
      return {
        status: 'submitted',
        job: { id: newActionId, kind: 'thread-participation', state: 'completed' },
        actionId: newActionId,
        readbackOnlyRecovery: false,
        publicWrites: 1,
        pendingHeartbeatCompletion: secondCompletion,
        heartbeatState: { activeRun },
        profileCheckSummary,
        envelope: nextEnvelope
      };
    },
    publicActionReadbackStep: async ({ envelope, heartbeatState, pendingHeartbeatCompletion }) => {
      readbackCalls += 1;
      assert.equal(heartbeatState.activeRun.runId, runId);
      if (readbackCalls === 1) {
        assert.equal(envelope.phase, 'public-readback');
        assert.equal(pendingHeartbeatCompletion, null);
        return {
          status: 'readback-recovery-pending',
          actionId: oldActionId,
          job: { id: oldActionId, kind: 'thread-participation', state: 'held' },
          readbackOnlyRecovery: true,
          publicWrites: 0,
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicVerificationStatus: 'unknown',
          publicReadbackEvidence: {
            available: true, visible: true, verified: false,
            remoteId: 'remote-old-thread-comment', commentId: 'remote-old-thread-comment',
            threadListed: true, renderedVerificationStatus: 'unknown'
          },
          heartbeatState,
          pendingHeartbeatCompletion: firstCompletion,
          envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
            phase: 'research-discovery',
            workUnit: null,
            completedWorkUnit: true,
            subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
          })
        };
      }
      if (readbackCalls === 2) {
      assert.equal(pendingHeartbeatCompletion.finishedAt, secondCompletion.finishedAt);
      return {
        status: 'processed',
        actionId: newActionId,
        job: { id: newActionId, kind: 'thread-participation', state: 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: {
          available: true,
          visible: true,
          verified: false,
          remoteId: 'remote-new-comment',
          commentId: 'remote-new-comment',
          threadListed: true,
          renderedVerificationStatus: 'unknown'
        },
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
      }
      assert.equal(readbackCalls, 3);
      assert.equal(pendingHeartbeatCompletion.finishedAt, thirdCompletion.finishedAt);
      return {
        status: 'processed',
        actionId: secondNewActionId,
        job: { id: secondNewActionId, kind: 'thread-participation', state: 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: {
          available: true,
          visible: true,
          verified: false,
          remoteId: 'remote-second-new-thread-comment',
          commentId: 'remote-second-new-thread-comment',
          threadListed: true,
          renderedVerificationStatus: 'unknown'
        },
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
    }
  });

  assert.equal(preparationCalls, 3);
  assert.equal(readbackCalls, 3);
  assert.ok(researchCalls.count > 0);
  assert.equal(outcome.publicActionJobId, secondNewActionId);
  assert.equal(outcome.publicActionWrites, 2);
  assert.equal(outcome.pendingHeartbeatCompletion.finishedAt, thirdCompletion.finishedAt);
  assert.ok(outcome.publicActionJobIds.includes(newActionId));
  assert.ok(outcome.publicActionJobIds.includes(secondNewActionId));
  assert.ok(outcome.publicActionRecoveryEvidence.some(item => item.actionId === oldActionId));
  assert.equal(outcome.envelope.phase, 'complete');
});

test('Profile A continues public actions after readback-only notification-reply recovery and research queueing', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const researchCalls = { count: 0 };
  const runId = 'rusty-online-20261221201500000';
  const slot = '2026-12-21T20:15:00.000Z';
  const leaseExpiresAt = '2026-12-21T21:15:00.000Z';
  const activeRun = { runId, startedAt: slot, leaseExpiresAt };
  const profileCheckSummary = { available: true, checkedAt: slot, wakeSlot: slot };
  const firstCompletion = {
    finishedAt: '2026-12-21T20:15:20.000Z',
    finalStatus: 'deferred',
    completionReason: 'public-action-readback-recovered',
    deadlineReached: false
  };
  const secondCompletion = {
    finishedAt: '2026-12-21T20:16:40.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const thirdCompletion = {
    finishedAt: '2026-12-21T20:17:20.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const oldActionId = 'notification-reply:old-after-readback';
  const newActionId = 'notification-reply:new-after-research';
  const secondNewActionId = 'notification-reply:second-after-research';
  let preparationCalls = 0;
  let readbackCalls = 0;
  const baseRuntimeFactory = publicActionReadyRuntimeFactory(runtime, researchCalls);
  const runtimeFactory = (env, options) => {
    const instance = baseRuntimeFactory(env, options);
    instance.repository.getHeartbeatState = async () => ({
      activeRun,
      nextHeartbeatAt: null,
      lastPublicWriteAt: null
    });
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: runId, scheduledAt: slot, workProfile: 'a' } },
    step,
    env: {},
    runtimeFactory,
    publicActionPreparationStep: async ({ envelope, leaseContinuation, profileCheckSummary: reusedProfileCheck, commentOnlyContinuation }) => {
      preparationCalls += 1;
      if (preparationCalls === 1) {
        assert.equal(leaseContinuation, undefined);
        const nextEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'public-readback',
          workUnit: { kind: 'public-readback', recordId: oldActionId },
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        });
        return {
          status: 'readback-recovery-pending',
          job: { id: oldActionId, kind: 'notification-reply', state: 'held' },
          actionId: oldActionId,
          readbackOnlyRecovery: true,
          transportOutcome: 'accepted',
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicReadbackEvidence: {
            available: true, visible: true, verified: false,
            remoteId: 'remote-old-comment', commentId: 'remote-old-comment',
            threadListed: true, renderedVerificationStatus: 'unknown'
          },
          receipt: {
            transportOutcome: 'accepted',
            submissionResult: { accepted: true, remoteId: 'remote-old-comment', remoteKind: 'comment' }
          },
          readbackRecoveries: [{
            jobId: oldActionId,
            kind: 'notification-reply',
            jobState: 'held',
            publicReadback: 'visible-unverified',
            publicVerificationStatus: 'unknown',
            resolution: { state: 'uncertain' },
            publicReadbackEvidence: {
              available: true,
              visible: true,
              verified: false,
              remoteId: 'remote-old-comment',
              commentId: 'remote-old-comment',
              threadListed: true,
              renderedVerificationStatus: 'unknown'
            }
          }],
          publicWrites: 0,
          pendingHeartbeatCompletion: null,
          heartbeatState: { activeRun },
          profileCheckSummary: null,
          envelope: nextEnvelope
        };
      }

      if (preparationCalls === 3) {
        assert.ok(researchCalls.count > 0, 'the third public-action pass must run after research');
        assert.deepEqual(leaseContinuation, {
          runId,
          startedAt: slot,
          leaseExpiresAt
        });
        assert.equal(commentOnlyContinuation, true);
        assert.deepEqual(reusedProfileCheck, profileCheckSummary);
        assert.equal(envelope.phase, 'public-write');
        assert.equal(envelope.publicWrites, 1);
        return createSubmittedContinuationOutcome({
          envelope,
          actionId: secondNewActionId,
          jobKind: 'notification-reply',
          writtenAt: '2026-12-21T20:17:00.000Z',
          completion: thirdCompletion,
          activeRun,
          profileCheckSummary
        });
      }

      assert.ok(researchCalls.count > 0, 'the second public-action pass must run after research');
      assert.deepEqual(leaseContinuation, {
        runId,
        startedAt: slot,
        leaseExpiresAt
      });
      assert.equal(reusedProfileCheck, null,
        'the initial readback-only recovery had no profile summary, so the first continuation must check it');
      assert.equal(envelope.phase, 'public-write');
      const activeActionEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'public-write',
        workUnit: { kind: 'public-action', recordId: newActionId },
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      });
      const publicActionsLane = activeActionEnvelope.subrequestBudgetSnapshot.lanes['public-actions'];
      const snapshotAfterWrite = {
        ...activeActionEnvelope.subrequestBudgetSnapshot,
        lanes: {
          ...activeActionEnvelope.subrequestBudgetSnapshot.lanes,
          'public-actions': {
            ...publicActionsLane,
            used: publicActionsLane.used + 1,
            remaining: publicActionsLane.remaining - 1
          }
        }
      };
      const nextEnvelope = advanceHeartbeatWorkflowEnvelope(activeActionEnvelope, {
        phase: 'public-readback',
        workUnit: { kind: 'public-readback', recordId: newActionId },
        completedWorkUnit: true,
        publicWrites: activeActionEnvelope.publicWrites + 1,
        lastPublicWriteAt: '2026-12-21T20:16:10.000Z',
        subrequestBudgetSnapshot: snapshotAfterWrite
      });
      return {
        status: 'submitted',
        job: { id: newActionId, kind: 'notification-reply', state: 'completed' },
        actionId: newActionId,
        readbackOnlyRecovery: false,
        publicWrites: 1,
        pendingHeartbeatCompletion: secondCompletion,
        heartbeatState: { activeRun },
        profileCheckSummary,
        envelope: nextEnvelope
      };
    },
    publicActionReadbackStep: async ({ envelope, heartbeatState, pendingHeartbeatCompletion }) => {
      readbackCalls += 1;
      assert.equal(heartbeatState.activeRun.runId, runId);
      if (readbackCalls === 1) {
        assert.equal(envelope.phase, 'public-readback');
        assert.equal(pendingHeartbeatCompletion, null);
        return {
          status: 'readback-recovery-pending',
          actionId: oldActionId,
          job: { id: oldActionId, kind: 'notification-reply', state: 'held' },
          readbackOnlyRecovery: true,
          publicWrites: 0,
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicVerificationStatus: 'unknown',
          publicReadbackEvidence: {
            available: true, visible: true, verified: false,
            remoteId: 'remote-old-comment', commentId: 'remote-old-comment',
            threadListed: true, renderedVerificationStatus: 'unknown'
          },
          heartbeatState,
          pendingHeartbeatCompletion: firstCompletion,
          envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
            phase: 'research-discovery',
            workUnit: null,
            completedWorkUnit: true,
            subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
          })
        };
      }
      if (readbackCalls === 2) {
      assert.equal(pendingHeartbeatCompletion.finishedAt, secondCompletion.finishedAt);
      return {
        status: 'processed',
        actionId: newActionId,
        job: { id: newActionId, kind: 'notification-reply', state: 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: {
          available: true,
          visible: true,
          verified: false,
          remoteId: 'remote-new-comment',
          commentId: 'remote-new-comment',
          threadListed: true,
          renderedVerificationStatus: 'unknown'
        },
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
      }
      assert.equal(readbackCalls, 3);
      assert.equal(pendingHeartbeatCompletion.finishedAt, thirdCompletion.finishedAt);
      return {
        status: 'processed',
        actionId: secondNewActionId,
        job: { id: secondNewActionId, kind: 'notification-reply', state: 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: {
          available: true,
          visible: true,
          verified: false,
          remoteId: 'remote-second-new-notification-comment',
          commentId: 'remote-second-new-notification-comment',
          threadListed: true,
          renderedVerificationStatus: 'unknown'
        },
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
    }
  });

  assert.equal(preparationCalls, 3);
  assert.equal(readbackCalls, 3);
  assert.ok(researchCalls.count > 0);
  assert.equal(outcome.publicActionJobId, secondNewActionId);
  assert.equal(outcome.publicActionWrites, 2);
  assert.equal(outcome.pendingHeartbeatCompletion.finishedAt, thirdCompletion.finishedAt);
  assert.ok(outcome.publicActionJobIds.includes(newActionId));
  assert.ok(outcome.publicActionJobIds.includes(secondNewActionId));
  assert.ok(outcome.publicActionRecoveryEvidence.some(item => item.actionId === oldActionId));
  assert.equal(outcome.envelope.phase, 'complete');
});

test('Profile B continues public comments after readback-only notification-reply recovery and research queueing', async () => {
  const step = durableStepStore();
  const sleeps = [];
  step.sleep = async (name, duration) => { sleeps.push({ name, duration }); };
  const runtime = runtimeFactoryCalls();
  const researchCalls = { count: 0 };
  const runId = 'rusty-online-20261221204500000';
  const slot = '2026-12-21T20:45:00.000Z';
  const leaseExpiresAt = '2026-12-21T21:45:00.000Z';
  const activeRun = { runId, startedAt: slot, leaseExpiresAt };
  const profileCheckSummary = { available: true, checkedAt: slot, wakeSlot: slot };
  const firstCompletion = {
    finishedAt: '2026-12-21T20:45:20.000Z',
    finalStatus: 'deferred',
    completionReason: 'public-action-readback-recovered',
    deadlineReached: false
  };
  const secondCompletion = {
    finishedAt: '2026-12-21T20:46:20.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const thirdCompletion = {
    finishedAt: '2026-12-21T20:47:00.000Z',
    finalStatus: 'processed',
    completionReason: 'public-action-processed',
    deadlineReached: false
  };
  const oldActionId = 'notification-reply:old-after-readback-b';
  const newActionId = 'notification-reply:new-after-research-b';
  const secondNewActionId = 'notification-reply:second-after-research-b';
  let preparationCalls = 0;
  let readbackCalls = 0;
  const baseRuntimeFactory = publicActionReadyRuntimeFactory(runtime, researchCalls);
  const runtimeFactory = (env, options) => {
    const instance = baseRuntimeFactory(env, options);
    instance.repository.getHeartbeatState = async () => ({
      activeRun,
      nextHeartbeatAt: null,
      lastPublicWriteAt: null
    });
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: runId, scheduledAt: slot, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory,
    publicActionPreparationStep: async ({ envelope, leaseContinuation, profileCheckSummary: reusedProfileCheck, commentOnlyContinuation }) => {
      preparationCalls += 1;
      if (preparationCalls === 1) {
        assert.equal(leaseContinuation, undefined);
        const nextEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'public-readback',
          workUnit: { kind: 'public-readback', recordId: oldActionId },
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        });
        return {
          status: 'readback-recovery-pending',
          job: { id: oldActionId, kind: 'notification-reply', state: 'held' },
          actionId: oldActionId,
          readbackOnlyRecovery: true,
          transportOutcome: 'accepted',
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicReadbackEvidence: {
            available: true, visible: true, verified: false,
            remoteId: 'remote-old-comment', commentId: 'remote-old-comment',
            threadListed: true, renderedVerificationStatus: 'unknown'
          },
          receipt: {
            transportOutcome: 'accepted',
            submissionResult: { accepted: true, remoteId: 'remote-old-comment', remoteKind: 'comment' }
          },
          readbackRecoveries: [{
            jobId: oldActionId,
            kind: 'notification-reply',
            jobState: 'held',
            publicReadback: 'visible-unverified',
            publicVerificationStatus: 'unknown',
            resolution: { state: 'uncertain' },
            publicReadbackEvidence: {
              available: true,
              visible: true,
              verified: false,
              remoteId: 'remote-old-comment',
              commentId: 'remote-old-comment',
              threadListed: true,
              renderedVerificationStatus: 'unknown'
            }
          }],
          publicWrites: 0,
          pendingHeartbeatCompletion: null,
          heartbeatState: { activeRun },
          profileCheckSummary,
          envelope: nextEnvelope
        };
      }

      if (preparationCalls === 3) {
        assert.ok(researchCalls.count > 0, 'the third public-action pass must run after research');
        assert.deepEqual(leaseContinuation, {
          runId,
          startedAt: slot,
          leaseExpiresAt
        });
        assert.equal(commentOnlyContinuation, true);
        assert.deepEqual(reusedProfileCheck, profileCheckSummary);
        assert.equal(envelope.phase, 'public-write');
        assert.equal(envelope.publicWrites, 1);
        assert.equal(sleeps.length, 1);
        assert.equal(sleeps[0].duration, '11 seconds');
        return createSubmittedContinuationOutcome({
          envelope,
          actionId: secondNewActionId,
          jobKind: 'notification-reply',
          writtenAt: '2026-12-21T20:46:41.000Z',
          completion: thirdCompletion,
          activeRun,
          profileCheckSummary
        });
      }

      assert.ok(researchCalls.count > 0, 'the second public-action pass must run after research');
      assert.deepEqual(leaseContinuation, {
        runId,
        startedAt: slot,
        leaseExpiresAt
      });
      assert.deepEqual(reusedProfileCheck, profileCheckSummary);
      assert.equal(envelope.phase, 'public-write');
      const activeActionEnvelope = advanceHeartbeatWorkflowEnvelope(envelope, {
        phase: 'public-write',
        workUnit: { kind: 'public-action', recordId: newActionId },
        subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
      });
      const publicActionsLane = activeActionEnvelope.subrequestBudgetSnapshot.lanes['public-actions'];
      const snapshotAfterWrite = {
        ...activeActionEnvelope.subrequestBudgetSnapshot,
        lanes: {
          ...activeActionEnvelope.subrequestBudgetSnapshot.lanes,
          'public-actions': {
            ...publicActionsLane,
            used: publicActionsLane.used + 1,
            remaining: publicActionsLane.remaining - 1
          }
        }
      };
      const nextEnvelope = advanceHeartbeatWorkflowEnvelope(activeActionEnvelope, {
        phase: 'public-readback',
        workUnit: { kind: 'public-readback', recordId: newActionId },
        completedWorkUnit: true,
        publicWrites: activeActionEnvelope.publicWrites + 1,
        lastPublicWriteAt: '2026-12-21T20:46:10.000Z',
        subrequestBudgetSnapshot: snapshotAfterWrite
      });
      return {
        status: 'submitted',
        job: { id: newActionId, kind: 'notification-reply', state: 'completed' },
        actionId: newActionId,
        readbackOnlyRecovery: false,
        publicWrites: 1,
        pendingHeartbeatCompletion: secondCompletion,
        heartbeatState: { activeRun },
        profileCheckSummary,
        envelope: nextEnvelope
      };
    },
    publicActionReadbackStep: async ({ envelope, heartbeatState, pendingHeartbeatCompletion }) => {
      readbackCalls += 1;
      assert.equal(heartbeatState.activeRun.runId, runId);
      if (readbackCalls === 1) {
        assert.equal(envelope.phase, 'public-readback');
        assert.equal(pendingHeartbeatCompletion, null);
        return {
          status: 'readback-recovery-pending',
          actionId: oldActionId,
          job: { id: oldActionId, kind: 'notification-reply', state: 'held' },
          readbackOnlyRecovery: true,
          publicWrites: 0,
          resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
          publicReadback: 'visible-unverified',
          publicVerificationStatus: 'unknown',
          publicReadbackEvidence: {
            available: true, visible: true, verified: false,
            remoteId: 'remote-old-comment', commentId: 'remote-old-comment',
            threadListed: true, renderedVerificationStatus: 'unknown'
          },
          heartbeatState,
          pendingHeartbeatCompletion: firstCompletion,
          envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
            phase: 'research-discovery',
            workUnit: null,
            completedWorkUnit: true,
            subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
          })
        };
      }
      if (readbackCalls === 2) {
      assert.equal(pendingHeartbeatCompletion.finishedAt, secondCompletion.finishedAt);
      return {
        status: 'processed',
        actionId: newActionId,
        job: { id: newActionId, kind: 'notification-reply', state: 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: {
          available: true,
          visible: true,
          verified: false,
          remoteId: 'remote-new-comment',
          commentId: 'remote-new-comment',
          threadListed: true,
          renderedVerificationStatus: 'unknown'
        },
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
      }
      assert.equal(readbackCalls, 3);
      assert.equal(pendingHeartbeatCompletion.finishedAt, thirdCompletion.finishedAt);
      return {
        status: 'processed',
        actionId: secondNewActionId,
        job: { id: secondNewActionId, kind: 'notification-reply', state: 'completed' },
        resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' },
        publicReadback: 'visible-unverified',
        publicVerificationStatus: 'unverified',
        publicReadbackEvidence: {
          available: true,
          visible: true,
          verified: false,
          remoteId: 'remote-second-new-notification-comment-b',
          commentId: 'remote-second-new-notification-comment-b',
          threadListed: true,
          renderedVerificationStatus: 'unknown'
        },
        heartbeatState,
        pendingHeartbeatCompletion,
        envelope: advanceHeartbeatWorkflowEnvelope(envelope, {
          phase: 'research-discovery',
          workUnit: null,
          completedWorkUnit: true,
          subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
        })
      };
    }
  });

  assert.equal(preparationCalls, 3);
  assert.equal(readbackCalls, 3);
  assert.ok(researchCalls.count > 0);
  assert.equal(outcome.publicActionJobId, secondNewActionId);
  assert.equal(outcome.publicActionWrites, 2);
  assert.equal(outcome.pendingHeartbeatCompletion.finishedAt, thirdCompletion.finishedAt);
  assert.ok(outcome.publicActionJobIds.includes(newActionId));
  assert.ok(outcome.publicActionJobIds.includes(secondNewActionId));
  assert.ok(outcome.publicActionRecoveryEvidence.some(item => item.actionId === oldActionId));
  assert.equal(outcome.envelope.phase, 'complete');
});

test('research checkpointing carries an incomplete protected Profile B unit forward without marking it complete or starving notifications', async () => {
  const candidateWorkUnit = {
    id: 'discussion-candidate:incomplete-protected-unit',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 8,
    submolt: 'general',
    sourceCreatedAt: '2026-12-21T20:30:00.000Z',
    firstDiscoveredAt: '2026-12-21T20:30:00.000Z',
    createdAt: '2026-12-21T20:30:00.000Z'
  };
  const calls = runtimeFactoryCalls({ candidateWorkUnit, incompleteResearch: true });
  const step = durableStepStore();
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: calls.factory
  });

  assert.equal(outcome.status, 'incomplete');
  assert.equal(outcome.protectedResearchStatus, 'incomplete');
  assert.deepEqual(outcome.protectedResearchDeferredWorkUnit, {
    kind: 'discussion-candidate',
    recordId: candidateWorkUnit.id,
    reason: 'protected-research-incomplete'
  });
  assert.equal(outcome.notificationStatus, 'committed');
  assert.equal(outcome.notificationLaneDeferredReason, null);
  assert.equal(calls.calls.researchUnits.length, 1);
  assert.equal(calls.calls.events.includes('notification-inbox'), true);
  assert.equal(calls.calls.events.indexOf('research-discussion-candidate') < calls.calls.events.indexOf('notification-inbox'), true);
  assert.equal(outcome.researchPhaseCheckpointed, false);
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.phase, 'complete');
  assert.equal(outcome.envelope.completedWorkUnitKeys.includes(
    'discussion-candidate:' + candidateWorkUnit.id
  ), false);
  assert.equal(workflowHeartbeatReportStatus(outcome, outcome.envelope, outcome.heartbeatCompletionStatus), 'completed-with-holds');
});


test('a budget-deferred Profile B RSS feed stops same-wake research but does not starve notifications', async () => {
  const calls = runtimeFactoryCalls({ deferredRssFeedId: 'federal-reserve-press' });
  const step = durableStepStore();
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: calls.factory
  });

  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.protectedResearchStatus, 'deferred');
  assert.deepEqual(calls.calls.researchUnits, ['rss-feed'],
    'the later same-wake research loop must not select SEC after Federal Reserve was deferred');
  assert.equal(calls.calls.events.includes('notification-inbox'), true,
    'independent notification processing must still run');
  assert.equal(outcome.researchPhaseCheckpointed, true,
    'a budget-deferred RSS cursor is durably checkpointed even though the feed remains pending');
  assert.deepEqual(outcome.protectedResearchDeferredWorkUnit, {
    kind: 'rss-feed',
    recordId: 'b:federal-reserve-press',
    reason: 'protected-research-budget-deferred',
    checkpointed: true
  });
  assert.equal(outcome.envelope.phase, 'complete');
  assert.ok(outcome.envelope.completedWorkUnitKeys.includes('rss-feed:b:federal-reserve-press'));
  assert.equal(outcome.envelope.completedWorkUnitKeys.includes('rss-feed:b:sec-press-releases'), false);
  const reportEvent = calls.repository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.equal(reportEvent.details.workflowSummary.researchPhaseCheckpointed, true);
  assert.ok(calls.repository.reports[0].stillWaiting.some(item =>
    item.includes('was safely deferred by its request budget') &&
    item.includes('b:federal-reserve-press')));
  assert.equal(workflowHeartbeatReportStatus(outcome, outcome.envelope, outcome.heartbeatCompletionStatus), 'completed-with-holds');
});


test('a budget-deferred Profile B discovery source stops same-wake research but does not starve notifications', async () => {
  const calls = runtimeFactoryCalls({
    discoveryDue: true,
    deferredDiscoveryScanId: heartbeatId
  });
  const step = durableStepStore();
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: calls.factory
  });

  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.protectedResearchStatus, 'deferred');
  assert.deepEqual(calls.calls.researchUnits, ['discussion-source'],
    'the post-notification loop must not attempt discovery finalisation after the search budget was deferred');
  assert.equal(calls.calls.events.includes('notification-inbox'), true,
    'independent notification processing must still run');
  assert.equal(outcome.researchPhaseCheckpointed, true,
    'a budget-deferred discovery source is durably checkpointed without finalising the scan');
  assert.deepEqual(outcome.protectedResearchDeferredWorkUnit, {
    kind: 'discussion-source',
    recordId: heartbeatId + ':posts:new',
    reason: 'protected-research-budget-deferred',
    checkpointed: true
  });
  assert.equal(outcome.envelope.phase, 'complete');
  assert.ok(outcome.envelope.completedWorkUnitKeys.includes(
    'discussion-source:' + heartbeatId + ':posts:new'
  ));
  assert.equal(outcome.envelope.completedWorkUnitKeys.includes(
    'discussion-discovery:discussion-discovery:' + heartbeatId
  ), false, 'the deferred discovery scan must not be finalised in the same heartbeat');
  const reportEvent = calls.repository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.equal(reportEvent.details.workflowSummary.researchPhaseCheckpointed, true);
  assert.ok(calls.repository.reports[0].stillWaiting.some(item =>
    item.includes('was safely deferred by its request budget') &&
    item.includes(heartbeatId + ':posts:new')));
  assert.equal(workflowHeartbeatReportStatus(outcome, outcome.envelope, outcome.heartbeatCompletionStatus), 'completed-with-holds');
});


test('final resource snapshots use report time rather than the earlier scheduled slot', async () => {
  const reportAt = '2026-12-21T20:47:00.000Z';
  const calls = runtimeFactoryCalls({ now: reportAt });
  const snapshotTimes = [];
  calls.repository.getBudgetSnapshots = async at => {
    snapshotTimes.push(at);
    return {};
  };
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step: durableStepStore(),
    env: {},
    runtimeFactory: calls.factory
  });
  assert.equal(outcome.status, 'complete');
  assert.deepEqual(snapshotTimes, [reportAt]);
  assert.notEqual(snapshotTimes[0], scheduledAt);
});

test('research job IDs flow into the heartbeat report as bounded safe opaque identifiers', () => {
  const researchJobIds = collectResearchJobIdsFromOutcomes(
    {
      outcomes: [
        { diagnostics: { jobIds: ['thread:one', 'thread:two', 'thread:one', 'Bearer secret-token'] } },
        { diagnostics: { jobIds: ['notification-reply:one'] } }
      ]
    },
    {
      outcomes: [
        { diagnostics: { jobIds: ['thread:three', '', null, 'bad id with spaces'] } }
      ]
    }
  );
  assert.deepEqual(researchJobIds, [
    'thread:one', 'thread:two', 'notification-reply:one', 'thread:three'
  ]);

  assert.deepEqual(collectHeartbeatReportJobIds({
    researchJobIds,
    notificationReplyJobId: 'notification-reply:one',
    publicActionJobId: 'ordinary-comment:one',
    publicActionRecoveryEvidence: [{ jobId: 'thread:four' }, { actionId: 'Bearer private-token' }]
  }), [
    'thread:one', 'thread:two', 'notification-reply:one', 'thread:three',
    'ordinary-comment:one', 'thread:four'
  ]);
});


test('partial Profile A comment-draft failures reach the durable report before research checkpoint', async () => {
  const profileAScheduledAt = '2026-12-21T20:15:00.000Z';
  const profileAHeartbeatId = 'rusty-online-20261221201500000';
  const candidateWorkUnit = {
    id: 'discussion-candidate:eligible',
    kind: 'discussion-candidate',
    submolt: 'general',
    title: 'A useful question',
    url: 'https://www.moltbook.com/post/eligible',
    sourceId: 'moltbook:discussion:eligible',
    createdAt: '2026-12-21T19:30:00.000Z',
    lastSeenAt: '2026-12-21T19:30:00.000Z',
    priority: 0.8,
    discoveryReason: 'high-signal discussion'
  };
  const researchMetrics = {
    initialCommentsDraftFailures: 3,
    initialCommentsFirstPassAccepted: 0,
    initialCommentsFirstPassFailures: 3,
    initialCommentsRepairedAccepted: 0,
    initialCommentDraftFailureReasons: { 'editorial-question-alignment-below-minimum': 3 },
    initialCommentDraftQaFailures: {},
    discussionCandidatesDeferred: 1,
    discussionCandidateDeferredReason: 'thread-read-unavailable'
  };
  const runtime = runtimeFactoryCalls({ candidateWorkUnit, incompleteResearch: true, researchMetrics, now: profileAScheduledAt });
  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: profileAHeartbeatId, scheduledAt: profileAScheduledAt, workProfile: 'a' } },
    step: durableStepStore(),
    env: {},
    runtimeFactory: runtime.factory
  });
  const reportEvent = runtime.repository.events.find(event => event.type === 'heartbeat-report-updated');
  assert.ok(reportEvent);
  assert.equal(outcome.researchPhaseCheckpointed, false);
  assert.equal(reportEvent.details.workflowSummary.initialCommentsDraftFailures, 3);
  assert.equal(reportEvent.details.workflowSummary.initialCommentsFirstPassAccepted, 0);
  assert.equal(reportEvent.details.workflowSummary.initialCommentsFirstPassFailures, 3);
  assert.deepEqual(reportEvent.details.workflowSummary.initialCommentDraftFailureReasons, {
    'editorial-question-alignment-below-minimum': 3
  });
  assert.equal(reportEvent.details.workflowSummary.discussionCandidatesDeferred, 1);
  assert.deepEqual(reportEvent.details.workflowSummary.discussionCandidateDeferredReasons, {
    'thread-read-unavailable': 1
  });
  assert.equal(runtime.repository.reports[0].counts.initialCommentsDraftFailures, 3);
  assert.deepEqual(runtime.repository.reports[0].counts.initialCommentDraftFailureReasons, {
    'editorial-question-alignment-below-minimum': 3
  });
  assert.equal(runtime.repository.reports[0].counts.discussionCandidatesDeferred, 1);
  assert.deepEqual(runtime.repository.reports[0].counts.discussionCandidateDeferredReasons, {
    'thread-read-unavailable': 1
  });
});


test('challenge acceptance is distinct from a rendered badge that static HTML cannot observe', () => {
  const actionId = 'thread-participation:challenge-verified-comment';
  const saved = {
    available: true,
    visible: true,
    remoteId: 'comment-remote-verified',
    verificationStatus: 'unknown',
    submissionVerificationStatus: 'verified',
    renderedVerificationStatus: 'unknown',
    renderedBadgeEvidence: {
      source: 'public-post-page-html',
      attempted: true,
      pageHtmlLength: 20480,
      commentIdPresentInHtml: false,
      exactCommentTextPresent: false,
      visibleVerifiedTextPresent: false,
      found: false,
      verified: false,
      evidence: 'rendered-green-verified-badge-not-confirmed'
    },
    readbackSource: 'anonymous-public-thread-comments',
    threadListed: true,
    profileListed: false,
    parentRelationConfirmed: false,
    evidence: 'matching-public-comment-visible-but-rendered-green-badge-not-confirmed'
  };
  const submissionOutcome = {
    status: 'submitted',
    publicWrites: 1,
    actionId,
    job: { id: actionId, kind: 'thread-participation', state: 'held' },
    receipt: {
      submissionResult: {
        verificationStatus: 'verified',
        verified: true,
        answerSubmissionAttempted: true,
        verificationAttemptCount: 2
      }
    }
  };
  const readbackOutcome = {
    status: 'processed',
    actionId,
    job: submissionOutcome.job,
    publicReadback: 'visible-unverified',
    publicVerificationStatus: 'verified',
    publicReadbackEvidence: saved,
    resolution: { state: 'uncertain', retryable: false }
  };

  const evidence = createWorkflowPublicActionEvidence(submissionOutcome, readbackOutcome);
  assert.equal(evidence.challengeVerificationStatus, 'verified');
  assert.equal(evidence.badgeObservationStatus, 'comment-not-present-in-static-html');
  assert.equal(evidence.publicVerificationStatus, 'unverified');
  assert.equal(evidence.renderedBadgeEvidence.pageHtmlLength, 20480);
  assert.equal(evidence.renderedBadgeEvidence.commentIdPresentInHtml, false);
  assert.equal(evidence.renderedBadgeEvidence.exactCommentTextPresent, false);

  const event = createWorkflowPublicActionEvent({
    heartbeatId: 'hb-challenge-badge-observation',
    at: scheduledAt,
    evidence
  });
  assert.equal(event.type, 'public-action-confirmed');
  assert.match(event.description, /exact public listing/u);
  assert.match(event.description, /Moltbook accepted its one-use challenge answer/u);
  assert.match(event.description, /separate verification metadata/u);
  assert.equal(event.details.challengeVerificationStatus, 'verified');
  assert.equal(event.details.badgeObservationStatus, 'comment-not-present-in-static-html');

  const [recovery] = createWorkflowPublicActionRecoveryEvidence([{
    jobId: actionId,
    kind: 'thread-participation',
    jobState: 'held',
    publicReadback: 'visible-unverified',
    publicVerificationStatus: 'verified',
    publicReadbackEvidence: saved,
    resolution: { state: 'uncertain', retryable: false, reason: 'comment-visible-verification-pending' }
  }]);
  assert.equal(recovery.publicActionStatus, 'published');
  assert.equal(recovery.challengeVerificationStatus, 'verified');
  assert.equal(recovery.badgeObservationStatus, 'comment-not-present-in-static-html');
  assert.equal(recovery.publicVerificationStatus, 'unverified');
});
test('GET-only post readback recovery permits a bounded comment-only continuation', () => {
  assert.equal(isReadbackRecoveryContinuationEligible({
    recoveredActionKind: 'post', readbackOnlyRecovery: true, publicWrites: 0
  }), true, 'a previously accepted post may be checked by GET and then allow unrelated fresh comment work');
  assert.equal(isReadbackRecoveryContinuationEligible({
    recoveredActionKind: 'post', readbackOnlyRecovery: true, publicWrites: 1
  }), false, 'a recovery with a public write in this wake must not use the readback-only allowance');
  assert.equal(isReadbackRecoveryContinuationEligible({
    recoveredActionKind: 'post', readbackOnlyRecovery: false, publicWrites: 0
  }), false, 'a normal post submission is not a readback-only recovery');
  assert.equal(isReadbackRecoveryContinuationEligible({
    recoveredActionKind: 'ordinary-comment', readbackOnlyRecovery: true, publicWrites: 0
  }), false, 'unapproved recovery kinds must not gain the continuation');
  assert.equal(isReadbackRecoveryContinuationEligible({
    recoveredActionKind: 'notification-reply', safeNotificationReplyRecovery: true,
    readbackOnlyRecovery: true, publicWrites: 0
  }), true, 'a notification reply with its exact safe recovery receipt retains the existing bounded continuation');
});

test('public readback mismatch fields survive into heartbeat evidence', () => {
  const actionId = 'post-readback-mismatch';
  const submission = {
    status: 'readback-recovery-pending',
    actionId,
    publicWrites: 0,
    readbackOnlyRecovery: true,
    job: { id: actionId, kind: 'post', state: 'deferred' }
  };
  const readback = {
    status: 'processed',
    actionId,
    readbackOnlyRecovery: true,
    job: { id: actionId, kind: 'post', state: 'deferred' },
    publicReadback: 'not-visible',
    publicVerificationStatus: 'pending',
    publicReadbackEvidence: {
      available: true, visible: false, remoteId: 'remote-post-mismatch',
      verificationStatus: 'pending', mismatchFields: ['author', 'timestamp', 'untrusted-field'],
      readbackAt: scheduledAt
    },
    resolution: { state: 'uncertain', retryable: false }
  };
  const evidence = createWorkflowPublicActionEvidence(submission, readback);
  assert.deepEqual(evidence.readbackMismatchFields, ['author', 'timestamp']);
});

test('expired discussion skips allow one bounded fresh-reply selection without weakening safety gates', () => {
  const base = {
    readbackRecoveryContinuationEligible: false,
    completedPublicActionContinuationEligible: true,
    continuationFoundWork: true,
    continuationOutcome: {
      job: { kind: 'thread-participation', state: 'failed', reason: 'discussion-expired' },
      publicWrites: 0
    },
    publicWrites: 1,
    followOnLeaseStillOwned: true,
    stepCount: 40
  };

  assert.equal(shouldRunAdditionalCommentContinuation(base), true,
    'a terminal zero-write discussion expiry after a genuine first write must allow one fresh comment/reply selection');
  assert.equal(shouldRunAdditionalCommentContinuation({ ...base, publicWrites: 3 }), false,
    'the three-public-write heartbeat ceiling remains absolute');
  assert.equal(shouldRunAdditionalCommentContinuation({ ...base, followOnLeaseStillOwned: false }), false,
    'a lost or expired lease must prevent a further selection');
  assert.equal(shouldRunAdditionalCommentContinuation({ ...base, stepCount: 44 }), false,
    'the existing Workflow step reserve must remain enforced');
  assert.equal(shouldRunAdditionalCommentContinuation({
    ...base,
    continuationOutcome: {
      job: { kind: 'thread-participation', state: 'held', reason: 'discussion-expired' },
      publicWrites: 0
    }
  }), false, 'held or uncertain work must not be treated as a terminal skip');
  assert.equal(shouldRunAdditionalCommentContinuation({
    ...base,
    continuationOutcome: {
      job: { kind: 'thread-participation', state: 'failed', reason: 'provider-error' },
      publicWrites: 0
    }
  }), false, 'only the exact discussion-expired terminal reason permits another selection');
  assert.equal(shouldRunAdditionalCommentContinuation({
    ...base,
    completedPublicActionContinuationEligible: false
  }), false, 'a terminal skip cannot create a continuation without an initial public write');
  assert.equal(shouldRunAdditionalCommentContinuation({
    ...base,
    readbackRecoveryContinuationEligible: true,
    completedPublicActionContinuationEligible: false,
    continuationOutcome: {
      job: { kind: 'thread-participation', state: 'failed', reason: 'discussion-expired' },
      publicWrites: 0
    },
    publicWrites: 0
  }), true, 'a terminal expired discussion after GET-only recovery must not consume the fresh-reply selection');
  assert.equal(shouldRunAdditionalCommentContinuation({
    ...base,
    readbackRecoveryContinuationEligible: true,
    completedPublicActionContinuationEligible: false,
    continuationOutcome: { publicWrites: 1 }
  }), true, 'the existing readback-recovery continuation path remains available');
});



test('expired notification replies are not treated as eligible backlog or a heartbeat hold', () => {
  const sync = createWorkflowNotificationSyncSummary({
    notificationOutcome: { status: 'pending-cursor-commit' },
    postQueueOutcome: { replyWorkPendingCount: 2 },
    replyOutcome: { status: 'empty', selectedCount: 0, expiredNotificationCount: 2 }
  });
  assert.deepEqual(sync, { available: true, durableBacklogAvailable: false });
  assert.equal(workflowHeartbeatReportStatus({
    status: 'complete', notificationStatus: 'complete', postQueueStatus: 'empty',
    notificationReplyStatus: 'empty', replyWorkPendingCount: 2
  }, { workUnit: null }, 'complete'), 'completed');
  assert.equal(workflowHeartbeatReportStatus({
    status: 'complete', replyWorkPendingCount: 2
  }, { workUnit: null }, 'complete'), 'completed-with-holds',
  'older summaries without selector status retain their conservative fallback');
  const unavailable = createWorkflowNotificationSyncSummary({
    notificationOutcome: { status: 'unavailable' },
    postQueueOutcome: { replyWorkPendingCount: 2 },
    replyOutcome: { status: 'unavailable' }
  });
  assert.equal(unavailable.durableBacklogAvailable, true,
    'an unavailable selector must not silently discard pending work');
});

test('Workflow instance carries measured D1 usage across durable step replay without rerunning completed work', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const event = { payload: { heartbeatId, scheduledAt, workProfile: 'b', preflightD1Usage: { version: 1, rowsRead: 0, rowsWritten: 0, queryCount: 0, unknownMetadataCount: 0, status: 'complete' } } };
  const runtimeFactory = (env, options) => {
    assert.ok(options.d1UsageMeter, 'every Workflow runtime must receive the shared per-step D1 meter');
    options.d1UsageMeter.recordResult({
      results: [],
      meta: { rows_read: 2, rows_written: 1 }
    });
    return runtime.factory(env, options);
  };

  const first = await runResearchWorkflowInstance({
    event, step, env: {}, runtimeFactory
  });
  const callsAfterFirst = runtime.calls.length;

  assert.equal(first.d1Usage.rowsRead, callsAfterFirst * 2);
  assert.equal(first.d1Usage.rowsWritten, callsAfterFirst);
  assert.equal(first.d1Usage.queryCount, callsAfterFirst);
  assert.equal(first.d1Usage.status, 'complete');

  const replay = await runResearchWorkflowInstance({
    event,
    step,
    env: {},
    runtimeFactory() {
      throw new Error('completed Workflow steps must replay their stored D1 usage without recreating runtimes');
    }
  });

  assert.deepEqual(replay.d1Usage, first.d1Usage);
  assert.equal(runtime.calls.length, callsAfterFirst);
});



test('Workflow governor metered wrapper rejects altered SQL before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const db = createMeteredD1GovernorDatabase(provider, createD1UsageMeter({ maxRowsRead: 30_000, maxRowsWritten: 500 }));
  const exactSql = 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1';
  const alteredSql = 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 2';

  assert.throws(
    () => db.prepare(alteredSql).bind('d1_account_usage_snapshot', 'latest'),
    /d1-sql-not-admitted/u
  );
  assert.throws(
    () => db.prepare(exactSql).bind('wrong_record_type', 'latest'),
    /d1-sql-bindings-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'altered SQL and invalid exact-SQL bindings must be rejected before provider prepare');

  db.prepare(exactSql).bind('d1_account_usage_snapshot', 'latest');
  assert.equal(providerPrepareCalls, 1,
    'the exact daily-governor SQL with valid bindings should prepare once');
});

test('required D1 governor reservation is validated before Workflow runtime construction', async () => {
  let runtimeFactoryCalls = 0;
  const event = {
    payload: {
      heartbeatId,
      scheduledAt,
      workProfile: 'b',
      preflightD1Usage: {
        version: 1,
        rowsRead: 2,
        rowsWritten: 1,
        queryCount: 2,
        unknownMetadataCount: 0,
        status: 'complete'
      }
    }
  };
  await assert.rejects(
    () => runResearchWorkflowInstance({
      event,
      env: { RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true' },
      runtimeFactory: async () => { runtimeFactoryCalls += 1; throw new Error('must not construct runtime'); }
    }),
    error => error.code === 'd1-governor-reservation-missing'
  );
  assert.equal(runtimeFactoryCalls, 0);
});

test('D1 governor reservation cannot be replayed against another heartbeat ID', async () => {
  let runtimeFactoryCalls = 0;
  const event = {
    payload: {
      heartbeatId,
      scheduledAt,
      workProfile: 'b',
      preflightD1Usage: {
        version: 1,
        rowsRead: 2,
        rowsWritten: 1,
        queryCount: 2,
        unknownMetadataCount: 0,
        status: 'complete'
      },
      preflightD1Reservation: {
        version: 1,
        heartbeatId: 'rusty-online-20261221201000000',
        dayUtc: '2026-12-21',
        slotIndex: 41,
        reservedRowsRead: 200_000,
        reservedRowsWritten: 4_000,
        estimatedRowsRead: 1000,
        estimatedRowsWritten: 100,
        remainingSlots: 7,
        reserveNextDayCarryover: true,
        snapshotRetrievedAt: '2026-12-21T20:45:00.000Z',
        snapshotWindowTo: '2026-12-21T20:45:00.000Z',
        status: 'pending',
        createdAt: '2026-12-21T20:45:00.000Z'
      }
    }
  };
  await assert.rejects(
    () => runResearchWorkflowInstance({
      event,
      env: { RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true' },
      runtimeFactory: async () => { runtimeFactoryCalls += 1; throw new Error('must not construct runtime'); }
    }),
    /does not match its natural heartbeat slot/u
  );
  assert.equal(runtimeFactoryCalls, 0);
});


test('valid bounded D1 reservation passes payload validation and reaches the pre-step guard', async () => {
  let runtimeFactoryCalls = 0;
  const event = {
    payload: {
      heartbeatId,
      scheduledAt,
      workProfile: 'b',
      preflightD1Usage: {
        version: 1,
        rowsRead: 2,
        rowsWritten: 1,
        queryCount: 2,
        unknownMetadataCount: 0,
        status: 'complete'
      },
      preflightD1Reservation: {
        version: 1,
        heartbeatId,
        dayUtc: '2026-12-21',
        slotIndex: 41,
        reservedRowsRead: 50_000,
        reservedRowsWritten: 1_000,
        estimatedRowsRead: 1_000,
        estimatedRowsWritten: 100,
        remainingSlots: 7,
        reserveNextDayCarryover: true,
        snapshotRetrievedAt: '2026-12-21T20:45:00.000Z',
        snapshotWindowTo: '2026-12-21T20:45:00.000Z',
        status: 'pending',
        createdAt: '2026-12-21T20:45:00.000Z'
      }
    }
  };
  await assert.rejects(
    () => runResearchWorkflowInstance({
      event,
      step: durableStepStore(),
      env: { RUSTY_D1_DAILY_GOVERNOR_REQUIRED: 'true' },
      runtimeFactory: async () => { runtimeFactoryCalls += 1; throw new Error('must not construct runtime'); }
    }),
    error => error.code === 'd1-governor-usage-unknown'
  );
  assert.equal(runtimeFactoryCalls, 0);
});
