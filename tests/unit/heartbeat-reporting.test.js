import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHeartbeatReport,
  createHeartbeatEvent,
  ERROR_CODE_CATALOGUE,
  safeErrorSourceCode,
  safeErrorSourceCodeFromError,
  formatHeartbeatReport,
  readLatestHeartbeatReport,
  saveHeartbeatProgress
} from '../../src/application/heartbeat-reporting.js';

test('report gives a plain-English result with counts, pending work, allowance and proof references', () => {
  const events = [
    createHeartbeatEvent({
      id: 'event-1', heartbeatId: 'hb-1', at: '2026-12-07T14:15:00.000Z',
      type: 'worker-step-finished', description: 'Rusty checked his public profile.',
      details: { workerRunId: 'worker-1' }
    }),
    createHeartbeatEvent({
      id: 'event-research-a', heartbeatId: 'hb-1', at: '2026-12-07T14:16:30.000Z',
      type: 'research-profile-completed', description: 'Rusty completed research Profile A.',
      details: { workProfile: 'a', outcome: 'completed', workerRunId: 'worker-2', feedItemsFound: 12, discussionsFound: 2, initialCommentsQueued: 1, followJobsQueued: 1, followCandidatesEligible: 2, followPlanning: { status: 'checked', candidatesSeen: 7, candidatesEligible: 2, jobsQueued: 1, skipped: { alreadyFollowed: 3, insufficientEvidence: 2 } }, warningCount: 0 }
    }),
    createHeartbeatEvent({
      id: 'event-2', heartbeatId: 'hb-1', at: '2026-12-07T14:16:00.000Z',
      type: 'public-action-confirmed', description: 'Rusty published a post and it appeared on his profile.',
      details: {
        confirmed: true, attempted: true, actionKind: 'post', actionId: 'post-1', jobId: 'job-1',
        remoteId: 'post-1', profileListed: true, renderedListed: true,
        profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
        publicReadbackVisible: true, publicReadbackStatus: 'visible'
      }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-1', startedAt: '2026-12-07T14:15:00.000Z',
    updatedAt: '2026-12-07T14:16:00.000Z', status: 'in-progress',
    events, pendingWork: ['Two comments are still waiting.'],
    profileCheck: { available: true, publicRecentPostsCount: 2, publicRecentCommentsCount: 3, latestPublicPostAt: '2026-12-08T21:05:00.000Z', latestPublicPostId: 'public-post-1', latestPublicCommentAt: '2026-12-08T21:20:00.000Z', latestPublicCommentId: 'public-comment-2' },
    problems: [], resourceUsage: { aiNeurons: { used: 120, remaining: 880, pending: 0, uncertain: 0 } }
  });
  assert.equal(report.counts.workerRuns, 1);
  assert.equal(report.counts.publicActionsVisible, 1);
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.postsVisible, 1);
  assert.equal(report.counts.postsConfirmed, 0);
  assert.equal(report.counts.researchProfilesCompleted, 1);
  assert.equal(report.counts.initialCommentsFirstPassAccepted, null);
  assert.equal(report.counts.initialCommentsFirstPassFailures, null);
  assert.equal(report.counts.initialCommentsRepairedAccepted, null);
  assert.equal(report.counts.initialCommentsFirstPassAcceptancePercent, null);
  assert.match(report.plainEnglish, /initial comments first pass accepted: not available/i);
  assert.deepEqual(report.proof.researchProfiles, [{
    profile: 'a', outcome: 'completed', workerRunId: 'worker-2',
    agentsFound: 0, feedItemsFound: 12, feedScans: 0, discussionsFound: 2,
    initialThreadsChecked: 0, initialCommentsQueued: 1, initialCommentsSkipped: 0, initialCommentsDraftFailures: 0, initialCommentsFirstPassAccepted: null, initialCommentsFirstPassFailures: null, initialCommentsRepairedAccepted: null, initialCommentDraftFailureReasons: {}, initialCommentDraftQaFailures: {}, followJobsQueued: 1, followCandidatesEligible: 2, followPlanning: { status: 'checked', candidatesSeen: 7, candidatesEligible: 2, jobsQueued: 1, skipped: { alreadyFollowed: 3, insufficientEvidence: 2 } }, warningCount: 0
  }]);
  assert.match(report.plainEnglish, /Rusty completed research Profile A/);
  assert.match(report.plainEnglish, /not finished yet/i);
  assert.match(report.plainEnglish, /Two comments are still waiting/);
  assert.match(report.plainEnglish, /AI neurons: used 120; left 880/);
  assert.match(report.plainEnglish, /post-1/);
  assert.match(report.plainEnglish, /Latest public post: 2026-12-08T21:05:00.000Z \(ID public-post-1\)/);
  assert.match(report.plainEnglish, /Latest public comment: 2026-12-08T21:20:00.000Z \(ID public-comment-2\)/);
});

test('Workflow report exposes real step and notification metrics instead of legacy zero counters', () => {
  const heartbeat = 'rusty-online-20261224161500000';
  const replyJob = 'notification-reply:workflow-summary-reply';
  const event = createHeartbeatEvent({
    id: heartbeat + ':workflow-report-updated',
    heartbeatId: heartbeat,
    at: '2026-12-24T16:15:00.000Z',
    type: 'heartbeat-report-updated',
    description: 'The durable Workflow heartbeat report was saved.',
    details: {
      workerRunId: heartbeat,
      wakeSlot: '2026-12-24T16:15:00.000Z',
      workflow: true,
      workProfile: 'a',
      workflowSummary: {
        workProfile: 'a',
        workflowStatus: 'incomplete',
        workflowStepCount: 31,
        notificationInboxReadStatus: 'available',
        notificationReadAttempts: 1,
        notificationPagesRead: 1,
        notificationsSeen: 10,
        notificationItemsProcessed: 10,
        notificationItemsPersisted: 10,
        notificationUnclassifiedItems: 0,
        notificationCategoryCounts: { reply: 4, mention: 3, comment: 3 },
        notificationPageHasMore: true,
        notificationPageFullyProcessed: true,
        notificationPagePostCount: 3,
        postQueueStatus: 'more-pending',
        notificationPageCursorStatus: 'held',
        notificationPostsChecked: 3,
        notificationCommentWorkUnitsProcessed: 3,
        notificationReplyDraftAttempts: 1,
        notificationReplyDraftAccepted: 1,
        notificationReplyJobsPersisted: 1,
        notificationReplyStatus: 'empty',
        notificationReplySelectedCount: 0,
        notificationReplyExpiredCount: 2,
        notificationReplyExpiryWarnings: [],
        notificationReplyJobId: replyJob,
        replyWorkPendingCount: 3,
        researchStepStatus: 'step-limit',
        researchStepsExecuted: 11,
        researchPhaseCheckpointed: false,
        protectedResearchStatus: 'step-limit',
        protectedResearchSteps: 11,
        publicWrites: 0,
        researchItemsSaved: null,
        requestBudgets: {
          optionalResearch: { used: 0, limit: 1 },
          discussionDiscovery: { used: 7, limit: 7 },
          freshThreadReads: { used: 3, limit: 3 }
        },
        jobIds: [replyJob]
      }
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: heartbeat,
    startedAt: '2026-12-24T16:15:00.000Z',
    updatedAt: '2026-12-24T16:16:00.000Z',
    finishedAt: '2026-12-24T16:16:00.000Z',
    scheduledSlot: '2026-12-24T16:15:00.000Z',
    status: 'completed-with-holds',
    events: [event],
    pendingWork: ['Three notification replies remain queued.']
  });

  assert.equal(report.counts.workerRuns, 1);
  assert.equal(report.counts.workflowRuns, 1);
  assert.equal(report.counts.workflowSteps, 31);
  assert.equal(report.counts.notificationsSeen, 10);
  assert.equal(report.counts.notificationPagesRead, 1);
  assert.equal(report.counts.notificationPostsChecked, 3);
  assert.equal(report.counts.notificationPostContinuations, 1);
  assert.equal(report.counts.notificationPostsAvailable, 3);
  assert.equal(report.counts.notificationCommentWorkUnitsProcessed, 3);
  assert.equal(report.counts.notificationCommentsChecked, null);
  assert.equal(report.counts.notificationRetirementFailures, null);
  assert.equal(report.counts.unclassifiedNotificationsHeld, 0);
  assert.equal(report.counts.unreadNotificationsReported, null);
  assert.equal(report.counts.notificationPostsSelected, null);
  assert.equal(report.counts.notificationCommentsMatched, null);
  assert.equal(report.counts.notificationDraftCooldownPauses, null);
  assert.equal(report.counts.notificationsAcknowledged, null);
  assert.equal(report.counts.notificationsRetired, null);
  assert.equal(report.counts.notificationsRetiredByCategory, null);
  assert.equal(report.counts.notificationDraftAttempts, 1);
  assert.equal(report.counts.notificationReplyDraftsAccepted, 1);
  assert.equal(report.counts.notificationReplyJobsPersisted, 1);
  assert.equal(report.counts.notificationReplyExpired, 2);
  assert.equal(report.counts.notificationReplyEligibleCandidates, 0);
  assert.equal(report.counts.researchItemsSaved, null);
  assert.equal(report.counts.researchProfilesAttempted, 1);
  assert.equal(report.counts.researchProfilesCompleted, 0);
  assert.equal(report.scheduledWakes[0].workflowSteps, 31);
  assert.equal(report.scheduledWakes[0].notificationsSeen, 10);
  assert.equal(report.proof.notificationContinuity[0].postsRemainingInPage, false);
  assert.equal(report.proof.notificationContinuity[0].pageCursorAdvanced, false);
  assert.equal(report.proof.notificationContinuity[0].durableBacklogAvailable, true);
  assert.equal(report.proof.jobIds.includes(replyJob), true);
  assert.equal(report.proof.researchProfiles[0].outcome, 'step-limit');
  assert.equal(report.proof.notificationInbox[0].notificationCategoryCounts.reply, 4);
  assert.equal(report.proof.notificationInbox[0].commentsChecked, null);
  assert.equal(report.proof.notificationInbox[0].notificationCommentWorkUnitsProcessed, 3);
  assert.equal(report.proof.notificationInbox[0].postQueueMorePending, true);
  assert.equal(report.proof.notificationInboxDiagnostics[0].replySelectionStatus, 'empty');
  assert.equal(report.proof.notificationInboxDiagnostics[0].eligibleReplyCandidates, 0);
  assert.equal(report.proof.notificationInboxDiagnostics[0].expiredReplyNotifications, 2);
  assert.equal(report.proof.notificationInboxDiagnostics[0].notificationReplyProcessingHeld, false);
  assert.equal(report.proof.notificationContinuity[0].replySelectionStatus, 'empty');
  assert.equal(report.proof.notificationContinuity[0].expiredReplyNotifications, 2);
  assert.match(report.plainEnglish, /Workflow steps: 31/u);
  assert.match(report.plainEnglish, /Research items saved: NOT AVAILABLE/u);
});

test('report refuses to call in-progress work completed and records no evidence as unknown', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-2', startedAt: '2026-12-07T14:15:00.000Z',
    updatedAt: '2026-12-07T14:15:30.000Z'
  });
  assert.equal(report.finishedAt, null);
  assert.match(formatHeartbeatReport(report), /Finished: Not finished yet/);
  assert.match(formatHeartbeatReport(report), /No allowance snapshot was saved/);
});

test('event identity is mandatory so retries can be safely recorded once', () => {
  assert.throws(() => createHeartbeatEvent({
    heartbeatId: 'hb-1', at: '2026-12-07T14:00:00.000Z', type: 'started'
  }), /event id required/);
  assert.throws(() => createHeartbeatEvent({
    id: 'e-1', heartbeatId: 'hb-1', at: 'bad', type: 'started'
  }), /valid date/);
});


test('heartbeat report reads the profile field emitted by the research runner', () => {
  const events = [
    createHeartbeatEvent({
      id: 'profile-a-actual', heartbeatId: 'hb-actual-profiles',
      at: '2026-12-11T18:15:10.000Z', type: 'research-profile-completed',
      description: 'Research Profile A completed.',
      details: { profile: 'a', status: 'completed', completed: true, feedItemsFound: 0, discussionsFound: 0 }
    }),
    createHeartbeatEvent({
      id: 'profile-b-actual', heartbeatId: 'hb-actual-profiles',
      at: '2026-12-11T18:45:10.000Z', type: 'research-profile-failed',
      description: 'Research Profile B failed.',
      details: { profile: 'b', status: 'failed', completed: false, feedItemsFound: 2, warningCount: 1 }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-actual-profiles',
    startedAt: '2026-12-11T18:15:00.000Z',
    updatedAt: '2026-12-11T18:45:20.000Z',
    status: 'completed-with-holds', events
  });
  assert.equal(report.counts.researchProfilesAttempted, 2);
  assert.equal(report.counts.researchProfilesCompleted, 1);
  assert.equal(report.counts.researchProfilesFailed, 1);
  assert.deepEqual(report.proof.researchProfiles.map(item => item.profile), ['a', 'b']);
  assert.deepEqual(report.proof.researchProfiles.map(item => item.outcome), ['completed', 'failed']);
});


test('report recognises research-profile-execution aliases for Profile A and Profile B', () => {
  const events = [
    createHeartbeatEvent({
      id: 'profile-execution-a', heartbeatId: 'hb-profile-aliases',
      at: '2026-12-11T17:15:10.000Z', type: 'research-profile-execution',
      description: 'Research Profile A execution completed.',
      details: { profile: 'a', status: 'completed', completed: true, feedItemsFound: 3 }
    }),
    createHeartbeatEvent({
      id: 'profile-execution-b', heartbeatId: 'hb-profile-aliases',
      at: '2026-12-11T17:45:10.000Z', type: 'research-profile-execution-failed',
      description: 'Research Profile B execution failed.',
      details: { profile: 'b', status: 'failed', completed: false, feedItemsFound: 1 }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-profile-aliases',
    startedAt: '2026-12-11T17:15:00.000Z',
    updatedAt: '2026-12-11T17:45:20.000Z',
    status: 'completed-with-holds', events
  });
  assert.equal(report.counts.researchProfilesAttempted, 2);
  assert.equal(report.counts.researchProfilesCompleted, 1);
  assert.equal(report.counts.researchProfilesFailed, 1);
  assert.deepEqual(report.proof.researchProfiles.map(item => item.profile), ['a', 'b']);
  assert.deepEqual(report.proof.researchProfiles.map(item => item.outcome), ['completed', 'failed']);
});



test('heartbeat report preserves nested summaries emitted by scheduled Profile A and B runs', () => {
  const events = [
    createHeartbeatEvent({
      id: 'profile-a-nested-summary', heartbeatId: 'hb-nested-profiles',
      at: '2026-12-11T23:15:10.000Z', type: 'research-profile-completed',
      description: 'Research Profile A completed.',
      details: {
        profile: 'a', status: 'completed', completed: true, workerRunId: 'worker-a',
        summary: { agentsFound: 1, feedItemsFound: 1, feedScans: 6, discussionsFound: 2, initialThreadsChecked: 3, initialCommentsQueued: 2, initialCommentsSkipped: 1, warnings: 0 }
      }
    }),
    createHeartbeatEvent({
      id: 'profile-b-nested-summary', heartbeatId: 'hb-nested-profiles',
      at: '2026-12-11T23:45:10.000Z', type: 'research-profile-completed',
      description: 'Research Profile B completed.',
      details: {
        profile: 'b', status: 'completed', completed: true, workerRunId: 'worker-b',
        summary: { agentsFound: 1, feedItemsFound: 0, feedScans: 5, discussionsFound: 2, initialThreadsChecked: 2, initialCommentsQueued: 2, initialCommentsSkipped: 0, warnings: 1 }
      }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-nested-profiles',
    startedAt: '2026-12-11T23:15:00.000Z',
    updatedAt: '2026-12-11T23:46:00.000Z',
    status: 'completed-with-holds',
    events
  });
  assert.equal(report.counts.researchProfilesAttempted, 2);
  assert.equal(report.counts.researchProfilesCompleted, 2);
  assert.deepEqual(report.proof.researchProfiles, [
    {
      profile: 'a', outcome: 'completed', workerRunId: 'worker-a',
      agentsFound: 1, feedItemsFound: 1, feedScans: 6, discussionsFound: 2,
      initialThreadsChecked: 3, initialCommentsQueued: 2, initialCommentsSkipped: 1, initialCommentsDraftFailures: 0, initialCommentsFirstPassAccepted: null, initialCommentsFirstPassFailures: null, initialCommentsRepairedAccepted: null, initialCommentDraftFailureReasons: {}, initialCommentDraftQaFailures: {}, followJobsQueued: 0, followCandidatesEligible: 0, followPlanning: null, warningCount: 0
    },
    {
      profile: 'b', outcome: 'completed', workerRunId: 'worker-b',
      agentsFound: 1, feedItemsFound: 0, feedScans: 5, discussionsFound: 2,
      initialThreadsChecked: 2, initialCommentsQueued: 2, initialCommentsSkipped: 0, initialCommentsDraftFailures: 0, initialCommentsFirstPassAccepted: null, initialCommentsFirstPassFailures: null, initialCommentsRepairedAccepted: null, initialCommentDraftFailureReasons: {}, initialCommentDraftQaFailures: {}, followJobsQueued: 0, followCandidatesEligible: 0, followPlanning: null, warningCount: 1
    }
  ]);
});


test('notification warning events do not inflate the research warning count', () => {
  const events = [
    createHeartbeatEvent({
      id: 'inbox-warning-summary-a', heartbeatId: 'hb-warning-types',
      at: '2026-12-11T23:15:00.000Z', type: 'notification-inbox-checked',
      description: 'Notification inbox checked.',
      details: { warnings: 3 }
    }),
    createHeartbeatEvent({
      id: 'inbox-warning-summary-b', heartbeatId: 'hb-warning-types',
      at: '2026-12-11T23:45:00.000Z', type: 'notification-inbox-checked',
      description: 'Notification inbox checked.',
      details: { warnings: 3 }
    }),
    ...Array.from({ length: 6 }, (_, index) => createHeartbeatEvent({
      id: 'notification-warning-' + index, heartbeatId: 'hb-warning-types',
      at: '2026-12-11T23:45:10.000Z', type: 'research-warning',
      description: 'Notification check warning: reply draft was rejected.',
      details: { warning: true }
    })),
    createHeartbeatEvent({
      id: 'actual-research-warning', heartbeatId: 'hb-warning-types',
      at: '2026-12-11T23:45:20.000Z', type: 'research-warning',
      description: 'Feed warning: arxiv source unavailable.',
      details: { warning: true }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-warning-types',
    startedAt: '2026-12-11T23:15:00.000Z',
    updatedAt: '2026-12-11T23:46:00.000Z',
    status: 'completed-with-holds',
    events
  });
  assert.equal(report.counts.notificationWarnings, 6);
  assert.equal(report.counts.researchWarnings, 1);
});

test('heartbeat report exposes unread inbox backlog, durable continuation and reply-queue pressure', () => {
  const event = createHeartbeatEvent({
    id: 'notification-inbox-1', heartbeatId: 'hb-inbox-proof',
    at: '2026-12-11T19:15:58.000Z', type: 'notification-inbox-checked',
    description: 'Rusty checked one post while unread notifications remain.',
    details: {
      wakeSlot: '2026-12-11T19:15:00.000Z',
      unreadCount: 50, notificationPagesRead: 1, notificationPagesRemaining: true,
      postsAvailableInPage: 29, postsSelected: 5, postsChecked: 1, postsRemainingInPage: true,
      commentsChecked: 56, homeActivityCommentsReported: 35, commentsRecoveredFromHomeActivity: 0,
      homeActivityPostDiagnostics: [{
        postId: 'post-1', fetchedCommentCount: 56, matchedNotificationCommentCount: 0,
        selectedCommentCount: 0, commentPageHasMore: true, commentPageCursorAvailable: true
      }],
      pendingNotificationRecordsLoaded: 4, pendingNotificationReplyJobs: 2,
      notificationReplyDraftBudget: 0, draftingPausedByBacklog: true,
      draftAttempts: 0, draftLimitReached: false, replyJobsCreated: 0,
      alreadyHandled: 0, pendingWork: 4, warnings: 1
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-inbox-proof',
    startedAt: '2026-12-11T19:15:48.000Z',
    updatedAt: '2026-12-11T19:16:04.000Z',
    finishedAt: '2026-12-11T19:16:04.000Z',
    status: 'completed-with-holds',
    events: [event]
  });
  assert.equal(report.counts.unreadNotificationsReported, 50);
  assert.equal(report.counts.notificationPagesRead, 1);
  assert.equal(report.counts.notificationPageContinuations, 1);
  assert.equal(report.counts.notificationPostsAvailable, 29);
  assert.equal(report.counts.notificationPostsChecked, 1);
  assert.equal(report.counts.notificationPostContinuations, 1);
  assert.equal(report.counts.notificationCommentsChecked, 56);
  assert.equal(report.counts.notificationCommentsMatched, 0);
  assert.equal(report.counts.notificationReplyJobsCreated, 0);
  assert.equal(report.counts.notificationPendingWork, 4);
  assert.equal(report.counts.notificationWarnings, 1);
  assert.equal(report.proof.notificationInbox[0].pendingNotificationRecordsLoaded, 4);
  assert.equal(report.proof.notificationInbox[0].draftingPausedByBacklog, true);
  assert.equal(report.proof.notificationInbox[0].homeActivityPostDiagnostics[0].commentPageCursorAvailable, true);
  assert.match(report.plainEnglish, /unread notifications reported: 50/);
  assert.match(report.plainEnglish, /notification posts checked: 1/);
});


test('heartbeat report distinguishes no-reply retirement from reply acknowledgement and unknown holds', () => {
  const events = [
    createHeartbeatEvent({
      id: 'inbox-retirement-summary',
      heartbeatId: 'hb-notification-retirement',
      at: '2026-12-19T16:15:00.000Z',
      type: 'notification-inbox-checked',
      description: 'Rusty checked the notification inbox.',
      details: {
        unreadCount: 3,
        noReplyNotificationsSeen: 2,
        noReplyNotificationsRetired: 2,
        notificationsRetiredByCategory: { reaction: 1, follow: 1 },
        notificationRetirementFailures: 0,
        unclassifiedNotificationsHeld: 1
      }
    }),
    createHeartbeatEvent({
      id: 'retired-reaction',
      heartbeatId: 'hb-notification-retirement',
      at: '2026-12-19T16:15:01.000Z',
      type: 'notification-retired',
      description: 'A reaction was read and recorded; no reply was needed.',
      details: { category: 'reaction', notificationId: 'reaction-1' }
    }),
    createHeartbeatEvent({
      id: 'retired-follow',
      heartbeatId: 'hb-notification-retirement',
      at: '2026-12-19T16:15:02.000Z',
      type: 'notification-retired',
      description: 'A new follower was read and recorded; no reply was needed.',
      details: { category: 'follow', notificationId: 'follow-1' }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-notification-retirement',
    startedAt: '2026-12-19T16:15:00.000Z',
    updatedAt: '2026-12-19T16:16:00.000Z',
    status: 'completed',
    events
  });
  assert.equal(report.counts.notificationsRetired, 2);
  assert.deepEqual(report.counts.notificationsRetiredByCategory, { reaction: 1, follow: 1 });
  assert.equal(report.counts.unclassifiedNotificationsHeld, 1);
  assert.equal(report.counts.notificationRetirementFailures, 0);
  assert.match(report.plainEnglish, /Notifications safely retired without a reply: 2/i);
  assert.match(report.plainEnglish, /Reactions — no reply needed: 1/i);
  assert.match(report.plainEnglish, /New followers — no reply needed: 1/i);
  assert.match(report.plainEnglish, /Notifications held because their type was not recognised: 1/i);
});

test('Social Pulse shows the actual public notification, sender, thread and confirmed reply', () => {
  const events = [
    createHeartbeatEvent({
      id: 'social-inbox-check', heartbeatId: 'hb-social-pulse',
      at: '2026-12-20T09:15:00.000Z', type: 'notification-inbox-checked',
      description: 'Rusty checked the public notification inbox.',
      details: {
        available: true, unreadCount: 1, notificationPagesRemaining: false,
        postsRemainingInPage: false, commentPagesRemaining: false,
        paginationCursorUnavailable: false
      }
    }),
    createHeartbeatEvent({
      id: 'social-comment-seen', heartbeatId: 'hb-social-pulse',
      at: '2026-12-20T09:15:01.000Z', type: 'notification-seen',
      description: 'Rusty saved a new public notification.',
      details: {
        notificationId: 'notification-1', category: 'reply-to-rusty-post',
        eventType: 'comment', authorName: 'MatesRates', actorId: 'agent-matesrates',
        receivedAt: '2026-12-20T09:14:30.000Z',
        postId: 'post-1', commentId: 'comment-1',
        content: 'What do you reckon, Rusty?'
      }
    }),
    createHeartbeatEvent({
      id: 'social-comment-seen-again', heartbeatId: 'hb-social-pulse',
      at: '2026-12-20T09:15:03.000Z', type: 'notification-seen',
      description: 'Rusty saved another public notification from the same account.',
      details: {
        notificationId: 'notification-2', category: 'reply-in-rusty-post-thread',
        eventType: 'comment', authorName: 'MatesRates', actorId: 'agent-matesrates',
        receivedAt: '2026-12-20T09:14:55.000Z',
        postId: 'post-1', commentId: 'comment-2',
        content: 'One more thing, Rusty.'
      }
    }),
    createHeartbeatEvent({
      id: 'social-reply-confirmed', heartbeatId: 'hb-social-pulse',
      at: '2026-12-20T09:15:20.000Z', type: 'notification-reply-confirmed',
      description: 'Rusty replied and confirmed the reply appeared.',
      details: { notificationId: 'notification-1', replyJobId: 'reply-job-1' }
    }),
    createHeartbeatEvent({
      id: 'social-follow-retired', heartbeatId: 'hb-social-pulse',
      at: '2026-12-20T09:15:02.000Z', type: 'notification-retired',
      description: 'A new follower was read and recorded.',
      details: {
        notificationId: 'notification-follow-1', category: 'follow',
        eventType: 'follow', authorName: 'NewAgent', actorId: 'agent-new-agent',
        receivedAt: '2026-12-20T09:14:00.000Z'
      }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-social-pulse',
    startedAt: '2026-12-20T09:15:00.000Z',
    updatedAt: '2026-12-20T09:16:00.000Z',
    status: 'completed',
    events
  });
  assert.equal(report.socialPulse.status, 'checked');
  assert.equal(report.socialPulse.events.length, 3);
  assert.equal(report.socialPulse.events[0].heartbeatId, 'hb-social-pulse');
  assert.equal(report.socialPulse.events[0].observedAt, '2026-12-20T09:15:01.000Z');
  assert.equal(report.socialPulse.events[0].authorName, 'MatesRates');
  assert.equal(report.socialPulse.events[0].content, 'What do you reckon, Rusty?');
  assert.equal(report.socialPulse.events[0].postId, 'post-1');
  assert.equal(report.socialPulse.events[0].commentId, 'comment-1');
  assert.equal(report.socialPulse.events[0].replyStatus, 'Reply confirmed visible on Moltbook.');
  assert.equal(report.socialPulse.events[1].authorName, 'MatesRates');
  assert.equal(report.socialPulse.events[1].replyStatus, 'No confirmed reply recorded in this heartbeat.');
  assert.equal(report.socialPulse.events[2].type, 'new follower');
  assert.equal(report.socialPulse.events[2].authorName, 'NewAgent');
  assert.deepEqual(report.socialPulse.repeatActorsThisHeartbeat, [{
    actorName: 'MatesRates', actorId: 'agent-matesrates', interactions: 2
  }]);
  assert.deepEqual(report.socialPulse.newFollowers, [{
    actorName: 'NewAgent', actorId: 'agent-new-agent', identityVerified: true,
    at: '2026-12-20T09:14:00.000Z', notificationId: 'notification-follow-1'
  }]);
  assert.match(report.plainEnglish, /SOCIAL PULSE/u);
  assert.match(report.plainEnglish, /What do you reckon, Rusty\?/u);
  assert.match(report.plainEnglish, /Reply confirmed visible on Moltbook/u);
  assert.match(report.plainEnglish, /new follower from @NewAgent/u);
  assert.match(report.plainEnglish, /voter identities are not supplied/u);
  assert.match(report.plainEnglish, /Repeat interactions from the same verified account.*@MatesRates \[account ID agent-matesrates\] \(2\)/u);
  assert.match(report.plainEnglish, /Cross-heartbeat relationship history is not yet available/u);
});

test('Social Pulse marks incomplete inbox coverage and does not invent missing identities or text', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-social-pulse-partial',
    startedAt: '2026-12-20T09:15:00.000Z',
    updatedAt: '2026-12-20T09:16:00.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: 'social-partial-inbox', heartbeatId: 'hb-social-pulse-partial',
        at: '2026-12-20T09:15:00.000Z', type: 'notification-inbox-checked',
        description: 'Rusty checked part of the inbox.',
        details: { available: true, notificationPagesRemaining: true }
      }),
      createHeartbeatEvent({
        id: 'social-identity-missing', heartbeatId: 'hb-social-pulse-partial',
        at: '2026-12-20T09:15:01.000Z', type: 'notification-seen',
        description: 'Rusty saved a public notification.',
        details: { notificationId: 'notification-unknown' }
      })
    ]
  });
  assert.equal(report.socialPulse.status, 'partial');
  assert.equal(report.socialPulse.events[0].authorName, null);
  assert.equal(report.socialPulse.events[0].content, null);
  assert.match(report.plainEnglish, /inbox partly checked/u);
  assert.match(report.plainEnglish, /account not identified by the source/u);
  assert.match(report.plainEnglish, /The source did not supply message text/u);
});

test('logical heartbeat report separates each scheduled wake and its profile activity', () => {
  const events = [
    createHeartbeatEvent({
      id: 'wake-a-start', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T13:45:01.000Z', type: 'worker-step-started',
      description: 'The 13:45 wake started.',
      details: { workerRunId: 'worker-b', wakeSlot: '2026-12-12T13:45:00.000Z' }
    }),
    createHeartbeatEvent({
      id: 'wake-a-finish', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T13:46:00.000Z', type: 'worker-step-finished',
      description: 'The 13:45 wake finished.',
      details: { workerRunId: 'worker-b', wakeSlot: '2026-12-12T13:45:00.000Z', status: 'processed' }
    }),
    createHeartbeatEvent({
      id: 'wake-a-profile', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T13:46:00.000Z', type: 'research-profile-completed',
      description: 'Research Profile B completed.',
      details: { workerRunId: 'worker-b', wakeSlot: '2026-12-12T13:45:00.000Z', profile: 'b', status: 'completed' }
    }),
    createHeartbeatEvent({
      id: 'wake-b-start', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T14:15:01.000Z', type: 'worker-step-started',
      description: 'The 14:15 wake started.',
      details: { workerRunId: 'worker-a', wakeSlot: '2026-12-12T14:15:00.000Z' }
    }),
    createHeartbeatEvent({
      id: 'wake-b-finish', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T14:16:00.000Z', type: 'worker-step-finished',
      description: 'The 14:15 wake finished.',
      details: { workerRunId: 'worker-a', wakeSlot: '2026-12-12T14:15:00.000Z', status: 'processed' }
    }),
    createHeartbeatEvent({
      id: 'wake-b-profile', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T14:16:00.000Z', type: 'research-profile-completed',
      description: 'Research Profile A completed.',
      details: { workerRunId: 'worker-a', wakeSlot: '2026-12-12T14:15:00.000Z', profile: 'a', status: 'completed' }
    }),
    createHeartbeatEvent({
      id: 'wake-b-action', heartbeatId: 'hb-two-wakes',
      at: '2026-12-12T14:16:10.000Z', type: 'public-action-held',
      description: 'A post is waiting for public verification.',
      details: { workerRunId: 'worker-a', wakeSlot: '2026-12-12T14:15:00.000Z', actionKind: 'post', attempted: true }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-two-wakes',
    startedAt: '2026-12-12T13:45:00.000Z',
    updatedAt: '2026-12-12T14:17:00.000Z',
    finishedAt: '2026-12-12T14:17:00.000Z',
    status: 'completed-with-holds',
    events
  });

  assert.equal(report.scheduledWakes.length, 2);
  assert.equal(report.scheduledWakes[0].wakeSlot, '2026-12-12T13:45:00.000Z');
  assert.deepEqual(report.scheduledWakes[0].researchProfiles, [{ profile: 'b', outcome: 'completed' }]);
  assert.equal(report.scheduledWakes[1].wakeSlot, '2026-12-12T14:15:00.000Z');
  assert.deepEqual(report.scheduledWakes[1].researchProfiles, [{ profile: 'a', outcome: 'completed' }]);
  assert.equal(report.scheduledWakes[1].publicActionsHeld, 1);
  assert.match(report.plainEnglish, /2026-12-12T13:45:00.000Z: 1 worker step/);
  assert.match(report.plainEnglish, /Profile B completed/);
  assert.match(report.plainEnglish, /2026-12-12T14:15:00.000Z: 1 worker step/);
  assert.match(report.plainEnglish, /Profile A completed/);
});


test('heartbeat proof keeps notification inbox read failures and bounded retry counts separate', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-notification-read-failure',
    startedAt: '2026-12-13T11:15:00.000Z',
    updatedAt: '2026-12-13T11:16:00.000Z',
    finishedAt: '2026-12-13T11:16:00.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: 'inbox-read-failed', heartbeatId: 'hb-notification-read-failure',
        at: '2026-12-13T11:15:30.000Z',
        type: 'notification-inbox-unavailable',
        description: 'Notification inbox read failed after bounded retries.',
        details: {
          reason: 'moltbook-notifications-read-failed',
          errorCode: 'CONNECTION_FAILED',
          failureCategory: 'network',
          errorEndpoint: '/api/v1/notifications',
          retryAttempts: 2
        }
      })
    ]
  });
  assert.deepEqual(report.proof.notificationReadFailures, [{
    at: '2026-12-13T11:15:30.000Z',
    reason: 'moltbook-notifications-read-failed',
    errorCode: 'RST-NET-001',
    sourceErrorCode: 'CONNECTION_FAILED',
    errorStatus: null,
    failureCategory: 'network',
    errorEndpoint: '/api/v1/notifications',
    retryAttempts: 2
  }]);
});

test('allowance-exhausted heartbeat report is a short, clear UTC resource lock notice', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-neuron-lock',
    startedAt: '2026-12-12T18:39:00.000Z',
    updatedAt: '2026-12-12T18:40:00.000Z',
    status: 'allowance-exhausted',
    resourceLock: { resource: 'Cloudflare Workers AI free daily allowance' },
    resourceUsage: { aiNeurons: { used: 10_000, remaining: 0, pending: 0, uncertain: 0 } }
  });

  assert.deepEqual(report.resourceLock, {
    resource: 'Cloudflare Workers AI free daily allowance',
    resetAt: '2026-12-13T00:00:00.000Z'
  });
  assert.equal(report.statusText, 'Rusty has run out of a Cloudflare Free daily resource allowance. It resets at 00:00 UTC.');
  assert.equal(report.plainEnglish, [
    "RUSTY'S HEARTBEAT REPORT",
    'Result: FAIL',
    'Rusty has run out of his Cloudflare Workers AI free daily allowance.',
    'It resets at 00:00 UTC (in 5 hours 20 minutes).',
    'Next scheduled heartbeat: 00:15 UTC, only if any separate safety hold has cleared.'
  ].join('\n'));
});


test('heartbeat report counts the exhausted post slots and shared 50-comment allowance', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-daily-activity-limits',
    startedAt: '2026-12-12T18:39:00.000Z',
    updatedAt: '2026-12-12T18:40:00.000Z',
    status: 'completed-with-holds',
    dailyActivity: {
      originalPosts: { used: 5, limit: 5 },
      communityComments: { used: 35, limit: 50 },
      joinedDiscussionComments: { used: 12, limit: 50 },
      notificationReplies: { used: 3, limit: 15 },
      combinedCommentReplies: { used: 50, limit: 50 }
    }
  });

  assert.deepEqual(report.dailyActivity, {
    originalPosts: { used: 5, limit: 5, remaining: 0 },
    communityComments: { used: 35, limit: 50, remaining: 15 },
    joinedDiscussionComments: { used: 12, limit: 50, remaining: 38 },
    notificationReplies: { used: 3, limit: 15, remaining: 12 },
    combinedCommentReplies: { used: 50, limit: 50, remaining: 0 },
    resetAt: '2026-12-13T00:00:00.000Z'
  });
  assert.match(report.plainEnglish, /used all 5 original post slots for today/i);
  assert.match(report.plainEnglish, /Original post slots: 5\/5 used/);
  assert.match(report.plainEnglish, /Ordinary community comments: 35\/50 used/);
  assert.match(report.plainEnglish, /Joined-discussion comments: 12\/50 used/);
  assert.match(report.plainEnglish, /Notification replies: 3\/15 used/);
  assert.match(report.plainEnglish, /Shared comment\/reply allowance: 50\/50 used/);
  assert.match(report.plainEnglish, /shared daily ceiling of 50 comment\/reply actions across ordinary comments, joined discussions and notification replies/i);
  assert.match(report.plainEnglish, /not a Cloudflare outage/i);
});


test('saved heartbeat progress keeps daily activity counts in the persisted report', async () => {
  let savedReport = null;
  const repository = {
    async recordHeartbeatEvent() { return { saved: true }; },
    async listHeartbeatEvents() { return []; },
    async saveHeartbeatReport(report) {
      savedReport = report;
      return { saved: true };
    }
  };
  const result = await saveHeartbeatProgress(repository, {
    heartbeatId: 'hb-saved-daily-activity',
    startedAt: '2026-12-12T18:39:00.000Z',
    at: '2026-12-12T18:40:00.000Z',
    status: 'completed',
    event: createHeartbeatEvent({
      id: 'hb-saved-daily-activity:event',
      heartbeatId: 'hb-saved-daily-activity',
      at: '2026-12-12T18:40:00.000Z',
      type: 'worker-step-finished',
      description: 'Rusty finished the heartbeat.'
    }),
    dailyActivity: {
      originalPosts: { used: 5, limit: 5 },
      communityComments: { used: 30, limit: 50 }
    }
  });

  assert.equal(savedReport.dailyActivity.originalPosts.used, 5);
  assert.equal(savedReport.dailyActivity.communityComments.used, 30);
  assert.equal(result.text, savedReport.plainEnglish,
    'the save path returns the summary already built with the report instead of formatting it again');
  assert.match(result.text, /Original post slots: 5\/5 used/);
  assert.match(result.text, /Ordinary community comments: 30\/50 used/);
});


test('heartbeat report identifies the shared comment ceiling when post slots remain', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-community-limit-only',
    startedAt: '2026-12-12T18:39:00.000Z',
    updatedAt: '2026-12-12T18:40:00.000Z',
    status: 'completed',
    dailyActivity: {
      originalPosts: { used: 2, limit: 5 },
      communityComments: { used: 30, limit: 50 },
      joinedDiscussionComments: { used: 12, limit: 50 },
      notificationReplies: { used: 8, limit: 15 },
      combinedCommentReplies: { used: 50, limit: 50 }
    }
  });

  assert.match(report.plainEnglish, /Original post slots: 2\/5 used/);
  assert.match(report.plainEnglish, /Ordinary community comments: 30\/50 used/);
  assert.match(report.plainEnglish, /Joined-discussion comments: 12\/50 used/);
  assert.match(report.plainEnglish, /Notification replies: 8\/15 used/);
  assert.match(report.plainEnglish, /Shared comment\/reply allowance: 50\/50 used/);

});


test('genuine heartbeat errors receive stable plain-English codes while safe holds remain non-errors', () => {
  const inboxFailure = createHeartbeatEvent({
    id: 'inbox-error-coded', heartbeatId: 'hb-error-catalogue',
    at: '2026-12-14T20:10:00.000Z', type: 'error-detected',
    description: 'Notification inbox request failed.',
    details: { error: true, errorCode: 'CONNECTION_FAILED', errorEndpoint: '/api/v1/notifications' }
  });
  assert.equal(inboxFailure.details.errorCode, 'RST-NET-001');
  assert.equal(inboxFailure.details.errorCategory, 'network');
  assert.equal(inboxFailure.details.errorDescription, 'Rusty could not connect to Moltbook.');

  const providerFailure = createHeartbeatEvent({
    id: 'provider-error-coded', heartbeatId: 'hb-error-catalogue',
    at: '2026-12-14T20:10:01.000Z', type: 'research-warning',
    description: 'Draft provider failed.',
    details: { error: true, reason: 'ai-provider-error', providerCode: 'upstream-unavailable' }
  });
  assert.equal(providerFailure.details.errorCode, 'RST-AI-001');

  const pipelineFailure = createHeartbeatEvent({
    id: 'writing-pipeline-error-coded', heartbeatId: 'hb-error-catalogue',
    at: '2026-12-14T20:10:01.500Z', type: 'research-warning',
    description: 'Writing pipeline failed before a verified inference result.',
    details: { error: true, reason: 'ai-writing-pipeline-error', pipelineErrorName: 'typeerror' }
  });
  assert.equal(pipelineFailure.details.errorCode, 'RST-WRITE-001');
  assert.equal(pipelineFailure.details.errorCategory, 'writing-pipeline');

  const workerStepPipelineFailure = createHeartbeatEvent({
    id: 'worker-step-writing-pipeline-error', heartbeatId: 'hb-error-catalogue',
    at: '2026-12-14T20:10:01.750Z', type: 'worker-step-finished',
    description: 'Scheduled post drafting failed outside inference.',
    details: { reason: 'ai-post-ai-writing-pipeline-error' }
  });
  assert.equal(workerStepPipelineFailure.details.errorCode, 'RST-WRITE-001');

  const safeHold = createHeartbeatEvent({
    id: 'safe-hold-not-error', heartbeatId: 'hb-error-catalogue',
    at: '2026-12-14T20:10:02.000Z', type: 'public-action-held',
    description: 'Held pending public readback.',
    details: { held: true, reason: 'public-readback-unavailable' }
  });
  assert.equal(Object.hasOwn(safeHold.details, 'errorCode'), false);

  const unknown = createHeartbeatEvent({
    id: 'unknown-error-coded', heartbeatId: 'hb-error-catalogue',
    at: '2026-12-14T20:10:03.000Z', type: 'error-detected',
    description: 'An error occurred.',
    details: { error: true }
  });
  assert.equal(unknown.details.errorCode, 'RST-UNK-001');
  assert.match(unknown.details.errorDescription, /do not know why yet/);
});


test('historical fault events are classified by evidence and normal holds stay out of the error count', () => {
  const blocked = createHeartbeatEvent({
    id: 'historic-blocked', heartbeatId: 'hb-history',
    at: '2026-12-14T19:15:00.000Z', type: 'notification-inbox-unavailable',
    description: 'Moltbook refused the request.',
    details: { reason: 'FORBIDDEN', errorCode: 'FORBIDDEN', errorStatus: 403, failureCategory: 'geo_blocked' }
  });
  assert.equal(blocked.details.errorCode, 'RST-PLAT-001');
  assert.equal(blocked.details.severity, 'warning');
  assert.match(blocked.details.errorDescription, /did not try to get around it/);

  const identity = createHeartbeatEvent({
    id: 'historic-identity', heartbeatId: 'hb-history',
    at: '2026-12-14T19:15:01.000Z', type: 'profile-check-unavailable',
    description: 'Profile identity mismatch.',
    details: { reason: 'profile-name-does-not-match-configured-rusty-account' }
  });
  assert.equal(identity.details.errorCode, 'RST-CFG-002');

  const ai = createHeartbeatEvent({
    id: 'historic-ai', heartbeatId: 'hb-history',
    at: '2026-12-14T19:15:02.000Z', type: 'worker-step-finished',
    description: 'Draft provider error.',
    details: { reason: 'ai-post-ai-provider-error' }
  });
  assert.equal(ai.details.errorCode, 'RST-AI-002');

  const report = buildHeartbeatReport({
    heartbeatId: 'hb-history', startedAt: '2026-12-14T19:15:00.000Z',
    updatedAt: '2026-12-14T19:16:00.000Z', status: 'in-progress',
    events: [blocked, identity, ai, {
      id: 'historic-hold', heartbeatId: 'hb-history',
      at: '2026-12-14T19:15:03.000Z', type: 'public-action-held',
      description: 'Public action held pending readback.',
      details: { reason: 'public-readback-unavailable' }
    }]
  });
  assert.equal(report.counts.errors, 2, 'the platform-access restriction is classified as a warning, while the two genuine faults remain errors');
});


test('an expected offline test adapter does not turn an unavailable inbox into a production error', () => {
  const event = createHeartbeatEvent({
    id: 'offline-inbox', heartbeatId: 'hb-offline',
    at: '2026-12-14T20:00:00.000Z', type: 'notification-inbox-unavailable',
    description: 'The isolated test has no external network.',
    details: { reason: 'isolated-network-disabled' }
  });
  assert.equal(Object.hasOwn(event.details, 'errorCode'), false);
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-offline', startedAt: '2026-12-14T20:00:00.000Z',
    updatedAt: '2026-12-14T20:01:00.000Z', status: 'completed',
    events: [event]
  });
  assert.equal(report.counts.errors, 0);
});


test('the isolated network-disabled profile check is a safe test outcome, not a production error', () => {
  const event = createHeartbeatEvent({
    id: 'isolated-profile-disabled', heartbeatId: 'hb-isolated',
    at: '2026-12-10T19:45:00.000Z', type: 'profile-check-unavailable',
    description: 'Rusty could not confirm his public profile in the isolated test.',
    details: { reason: 'isolated-network-disabled', available: false }
  });
  assert.equal(Object.hasOwn(event.details, 'errorCode'), false);
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-isolated', startedAt: '2026-12-10T19:45:00.000Z',
    updatedAt: '2026-12-10T19:46:00.000Z', status: 'completed',
    events: [event]
  });
  assert.equal(report.counts.profileChecksUnavailable, 1);
  assert.equal(report.counts.errors, 0);
});


test('plain-English report lists genuine errors with stable codes separately from operational notes', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-readable-errors',
    startedAt: '2026-12-14T20:20:00.000Z',
    updatedAt: '2026-12-14T20:21:00.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: 'readable-error', heartbeatId: 'hb-readable-errors',
        at: '2026-12-14T20:20:30.000Z', type: 'notification-inbox-unavailable',
        description: 'Notification inbox request failed.',
        details: { reason: 'CONNECTION_FAILED', errorCode: 'CONNECTION_FAILED' }
      }),
      createHeartbeatEvent({
        id: 'readable-hold', heartbeatId: 'hb-readable-errors',
        at: '2026-12-14T20:20:40.000Z', type: 'public-action-held',
        description: 'A public action is held pending readback.',
        details: { reason: 'public-readback-unavailable' }
      })
    ],
    problems: ['One public action is safely held pending readback.']
  });
  assert.equal(report.errorDetails.length, 1);
  assert.equal(report.errorDetails[0].errorCode, 'RST-NET-001');
  assert.match(report.plainEnglish, /GENUINE ERRORS[\s\S]*RST-NET-001: Rusty could not connect to Moltbook/);
  assert.match(report.plainEnglish, /NOTES AND ITEMS NEEDING ATTENTION[\s\S]*safely held/);
  assert.doesNotMatch(report.plainEnglish, /RST-PUB-001/);
});


test('logical heartbeat does not double-count unread inbox snapshots or repeated page totals', () => {
  const events = [
    createHeartbeatEvent({
      id: 'inbox-step-one', heartbeatId: 'hb-inbox-steps',
      at: '2026-12-15T09:15:48.000Z', type: 'notification-inbox-checked',
      description: 'First bounded inbox step.',
      details: { unreadCount: 50, notificationPagesRead: 1, postsAvailableInPage: 27, postsSelected: 5, postsChecked: 5, commentsChecked: 63 }
    }),
    createHeartbeatEvent({
      id: 'inbox-step-two', heartbeatId: 'hb-inbox-steps',
      at: '2026-12-15T09:16:55.000Z', type: 'notification-inbox-checked',
      description: 'Second bounded inbox step.',
      details: { unreadCount: 50, notificationPagesRead: 1, postsAvailableInPage: 27, postsSelected: 5, postsChecked: 5, commentsChecked: 125 }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-inbox-steps',
    startedAt: '2026-12-15T09:15:00.000Z',
    updatedAt: '2026-12-15T09:17:00.000Z',
    finishedAt: '2026-12-15T09:17:00.000Z',
    status: 'completed-with-holds',
    events
  });
  assert.equal(report.counts.unreadNotificationsReported, 50);
  assert.equal(report.counts.notificationPostsAvailable, 27);
  assert.equal(report.counts.notificationPagesRead, 2);
  assert.equal(report.counts.notificationPostsSelected, 10);
  assert.equal(report.counts.notificationPostsChecked, 10);
  assert.equal(report.counts.notificationCommentsChecked, 188);
});

test('any held work reports FAIL even when the hold safely prevents a public action', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-safe-no-comment',
    startedAt: '2026-12-15T15:15:00.000Z',
    updatedAt: '2026-12-15T15:16:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'safe-held-work', heartbeatId: 'hb-safe-no-comment',
      at: '2026-12-15T15:16:00.000Z', type: 'work-item-held',
      description: 'A reply was safely deferred.',
      details: { reason: 'draft-retry-cooldown-active' }
    }), createHeartbeatEvent({
      id: 'first-pass-diagnostics', heartbeatId: 'hb-safe-no-comment',
      at: '2026-12-15T15:16:00.000Z', type: 'research-profile-execution',
      description: 'First-pass discussion drafting diagnostics.',
      details: { summary: { initialCommentsFirstPassAccepted: 1, initialCommentsFirstPassFailures: 2, initialCommentsRepairedAccepted: 1 } }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.initialCommentsFirstPassAccepted, 1);
  assert.equal(report.counts.initialCommentsFirstPassFailures, 2);
  assert.equal(report.counts.initialCommentsRepairedAccepted, 1);
  assert.equal(report.counts.initialCommentsFirstPassAcceptancePercent, 33.3);
  assert.match(formatHeartbeatReport(report), /Result: FAIL/u);
});

test('heartbeat report preserves first-pass discussion failure reasons and QA category counts', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-first-pass-reasons',
    startedAt: '2026-12-19T13:15:00.000Z',
    updatedAt: '2026-12-19T13:16:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'first-pass-reason-summary',
      heartbeatId: 'hb-first-pass-reasons',
      at: '2026-12-19T13:15:45.000Z',
      type: 'research-profile-execution',
      description: 'Profile A discussion drafts were rejected on first pass.',
      details: {
        profile: 'a',
        summary: {
          initialCommentsFirstPassAccepted: 0,
          initialCommentsFirstPassFailures: 3,
          initialCommentsRepairedAccepted: 2,
          initialCommentDraftFailureReasons: {
            'editorial-quality-rejected': 2,
            'comment-self-check-failed': 1
          },
          initialCommentDraftQaFailures: {
            'reader-value': 2,
            'specificity': 1,
            'personality': 2,
            'wit-edge': 1
          }
        }
      }
    })]
  });

  assert.deepEqual(report.counts.initialCommentDraftFailureReasons, {
    'editorial-quality-rejected': 2,
    'comment-self-check-failed': 1
  });
  assert.deepEqual(report.counts.initialCommentDraftQaFailures, {
    'reader-value': 2,
    specificity: 1,
    personality: 2,
    'wit-edge': 1
  });
  assert.deepEqual(report.proof.researchProfiles[0].initialCommentDraftFailureReasons, {
    'editorial-quality-rejected': 2,
    'comment-self-check-failed': 1
  });
  assert.deepEqual(report.proof.researchProfiles[0].initialCommentDraftQaFailures, {
    'reader-value': 2,
    specificity: 1,
    personality: 2,
    'wit-edge': 1
  });
  assert.match(report.plainEnglish, /Initial discussion draft failure reasons: editorial-quality-rejected 2, comment-self-check-failed 1/u);
  assert.match(report.plainEnglish, /Initial discussion QA checks failed: reader-value 2, specificity 1, personality 2, wit-edge 1/u);
  assert.match(report.plainEnglish, /initial comment draft failure reasons: editorial-quality-rejected 2, comment-self-check-failed 1/u);
  assert.doesNotMatch(report.plainEnglish, /\[object Object\]/u);
});

test('completed-with-holds reports FAIL even if the held-job event was omitted', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-missing-hold-event', startedAt: '2026-12-15T15:15:00.000Z',
    updatedAt: '2026-12-15T15:16:00.000Z', status: 'completed-with-holds', events: []
  });
  assert.equal(report.outcome, 'FAIL');
});

test('paused final heartbeat cannot receive PASS when held-event details are missing', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-paused-without-hold-event', startedAt: '2026-12-19T10:00:00.000Z',
    updatedAt: '2026-12-19T10:01:00.000Z', finishedAt: '2026-12-19T10:01:00.000Z',
    status: 'paused', events: []
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.heldItems, 1);
  assert.match(formatHeartbeatReport(report), /Result: FAIL/u);
  assert.ok(report.problems.some(problem => /Held work remains unfinished/u.test(problem)));
});

test('public action events with the same stable action ID are counted once', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-duplicate-public-action-events',
    startedAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:01:00.000Z',
    status: 'completed',
    events: [
      createHeartbeatEvent({
        id: 'action-attempted', heartbeatId: 'hb-duplicate-public-action-events',
        at: '2026-12-20T10:00:10.000Z', type: 'public-action-attempted',
        description: 'A joined-discussion comment was submitted.',
        details: { actionKind: 'thread-participation', actionId: 'joined-comment-42', attempted: true }
      }),
      createHeartbeatEvent({
        id: 'action-visible', heartbeatId: 'hb-duplicate-public-action-events',
        at: '2026-12-20T10:00:20.000Z', type: 'public-action-confirmed',
        description: 'The same comment is visible but verification is pending.',
        details: {
          actionKind: 'thread-participation', actionId: 'joined-comment-42',
          attempted: true, remoteId: 'joined-comment-42', threadListed: true, publicReadbackVisible: true,
          publicReadbackStatus: 'visible-unverified',
          publicVerificationStatus: 'pending'
        }
      })
    ]
  });
  assert.equal(report.counts.publicActionsAttempted, 1);
  assert.equal(report.counts.publicActionsVisible, 1);
  assert.equal(report.counts.commentActionsAttempted, 1);
  assert.equal(report.counts.commentActionsVisible, 1);
  assert.equal(report.counts.commentActionsNotVerified, 1);
  assert.equal(report.counts.commentsConfirmed, 0);
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.heldPublicActions.length, 1);
  assert.equal(report.heldPublicActions[0].actionId, 'joined-comment-42');
  assert.equal(report.visibleButUnverifiedActions.length, 1);
  assert.equal(report.outcome, 'FAIL');
});

test('pending readback-only public actions and legacy held states remain counted', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-pending-readback-hold',
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed',
    events: [
      createHeartbeatEvent({
        id: 'readback-pending',
        heartbeatId: 'hb-pending-readback-hold',
        at: '2026-12-22T20:45:30.000Z',
        type: 'public-action-readback-updated',
        description: 'The exact public item is still awaiting readback.',
        details: {
          actionId: 'reply-pending-42',
          readbackOnlyRecovery: true,
          publicReadbackVisible: false,
          publicReadbackStatus: 'readback-pending'
        }
      }),
      createHeartbeatEvent({
        id: 'legacy-held-state',
        heartbeatId: 'hb-pending-readback-hold',
        at: '2026-12-22T20:45:40.000Z',
        type: 'work-item-updated',
        description: 'A legacy work item remains held.',
        details: { job: { id: 'job-legacy-held', state: 'held' } }
      })
    ]
  });
  assert.equal(report.counts.heldItems, 2);
  assert.equal(report.outcome, 'FAIL');
});

test('duplicate held events for the same job count once and cannot receive PASS', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-duplicate-holds', startedAt: '2026-12-19T10:00:00.000Z',
    updatedAt: '2026-12-19T10:01:00.000Z', status: 'completed',
    events: [
      createHeartbeatEvent({ id: 'hold-one', heartbeatId: 'hb-duplicate-holds', at: '2026-12-19T10:00:10.000Z', type: 'work-item-held', description: 'A post draft is held.', details: { jobId: 'scheduled-post:2026-12-19:participation' } }),
      createHeartbeatEvent({ id: 'hold-two', heartbeatId: 'hb-duplicate-holds', at: '2026-12-19T10:00:20.000Z', type: 'work-item-held', description: 'The same post draft remains held.', details: { jobId: 'scheduled-post:2026-12-19:participation' } })
    ]
  });
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.outcome, 'FAIL');
});

test('final initial-discussion and notification draft failures cannot receive PASS', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-final-draft-failures', startedAt: '2026-12-19T10:00:00.000Z',
    updatedAt: '2026-12-19T10:01:00.000Z', status: 'completed',
    events: [
      createHeartbeatEvent({ id: 'research-final-draft-failure', heartbeatId: 'hb-final-draft-failures', at: '2026-12-19T10:00:20.000Z', type: 'research-profile-completed', description: 'Profile A finished with a rejected initial comment.', details: { profile: 'a', summary: { initialCommentsDraftFailures: 1 } } }),
      createHeartbeatEvent({ id: 'notification-final-draft-failure', heartbeatId: 'hb-final-draft-failures', at: '2026-12-19T10:00:30.000Z', type: 'research-warning', description: 'Notification check warning: A reply draft was rejected (ai-provider-error) and recorded.', details: { warning: true } }),
      createHeartbeatEvent({ id: 'notification-prompt-budget-failure', heartbeatId: 'hb-final-draft-failures', at: '2026-12-19T10:00:40.000Z', type: 'research-warning', description: 'Notification check warning: Reply draft failed for notification moltbook-notification:comment-42: writing-system-prompt-exceeds-reserved-input-limit', details: { warning: true } })
    ]
  });
  assert.equal(report.counts.initialCommentsDraftFailures, 1);
  assert.equal(report.counts.notificationDraftFailures, 2);
  assert.equal(report.outcome, 'FAIL');
});

test('a rejected one-use challenge answer reports FAIL', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-verification-failed',
    startedAt: '2026-12-15T15:15:00.000Z',
    updatedAt: '2026-12-15T15:16:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'challenge-failed', heartbeatId: 'hb-verification-failed',
      at: '2026-12-15T15:16:00.000Z', type: 'public-action-held',
      description: 'A comment was held after challenge verification failed.',
      details: {
        actionKind: 'ordinary-comment', attempted: true, confirmed: false,
        verificationRequired: true, verificationStatus: 'failed',
        verificationAttemptCount: 1, answerSubmissionAttempted: true,
        verificationReason: 'moltbook-rejected-verification'
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.match(formatHeartbeatReport(report), /Result: FAIL/u);
});

test('an attempted comment without public visibility confirmation reports FAIL', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-comment-unconfirmed',
    startedAt: '2026-12-15T15:15:00.000Z',
    updatedAt: '2026-12-15T15:16:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'comment-not-visible', heartbeatId: 'hb-comment-unconfirmed',
      at: '2026-12-15T15:16:00.000Z', type: 'public-action-attempted',
      description: 'A comment attempt could not be confirmed publicly.',
      details: {
        actionKind: 'ordinary-comment', attempted: true, confirmed: false,
        resolution: 'not-visible'
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
});

test('an attempted public comment with unavailable readback reports FAIL and retains NOT VERIFIED evidence', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-comment-readback-unavailable',
    startedAt: '2026-12-15T15:15:00.000Z',
    updatedAt: '2026-12-15T15:16:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'comment-readback-unavailable', heartbeatId: 'hb-comment-readback-unavailable',
      at: '2026-12-15T15:16:00.000Z', type: 'public-action-held',
      description: 'The comment is held because Moltbook readback was unavailable.',
      details: {
        actionKind: 'ordinary-comment', attempted: true, confirmed: false,
        resolution: 'uncertain', resolutionReason: 'public-readback-unavailable'
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.commentActionsUnconfirmed, 1);
  assert.equal(report.counts.commentActionsNotVisible, 0);
  assert.equal(report.counts.commentActionsNotVerified, 1);
  assert.match(formatHeartbeatReport(report), /comment actions not verified: 1/u);
});

test('heartbeat report retains per-action rendered Verified badge readback evidence', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-public-readback-evidence',
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: 'hb-public-readback-evidence:workflow-report',
      heartbeatId: 'hb-public-readback-evidence',
      at: '2026-12-22T20:46:00.000Z',
      type: 'heartbeat-report-updated',
      description: 'The durable Workflow heartbeat report was saved.',
      details: {
        publicActionEvent: createHeartbeatEvent({
          id: 'hb-public-readback-evidence:public-action:action-verified',
          heartbeatId: 'hb-public-readback-evidence',
          at: '2026-12-22T20:46:00.000Z',
          type: 'public-action-confirmed',
          description: 'Public ordinary-comment action action-verified was confirmed by readback.',
          details: {
            actionId: 'action-verified',
            jobId: 'job-verified',
            actionKind: 'ordinary-comment',
            attempted: true,
            publicReadbackStatus: 'visible',
            publicReadbackVisible: true,
            publicVerificationStatus: 'verified',
            renderedVerificationStatus: 'verified',
            threadListed: true,
            readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
            renderedBadgeEvidence: {
              source: 'public-post-page-html',
              commentId: 'comment-remote-1',
              found: true,
              verified: true,
              evidence: 'green-verified-badge-confirmed'
            },
            readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
            remoteId: 'comment-remote-1',
            resolution: 'visible',
            verificationRequired: true
          }
        })
      }
    })]
  });
  assert.equal(report.publicActionReadbacks.length, 1);
  assert.equal(report.publicActionReadbacks[0].actionId, 'action-verified');
  assert.equal(report.publicActionReadbacks[0].publicVerificationStatus, 'verified');
  assert.equal(report.publicActionReadbacks[0].renderedBadgeEvidence.verified, true);
  assert.match(formatHeartbeatReport(report), /PUBLIC ACTION READBACK EVIDENCE/u);
  assert.match(formatHeartbeatReport(report), /green Verified badge confirmed/u);
  assert.match(formatHeartbeatReport(report), /comment-remote-1/u);
});


test('Workflow readback report never treats API-only verified status as a green badge pass', () => {
  const actionEvent = createHeartbeatEvent({
    id: 'hb-api-only:public-action:comment-api-only',
    heartbeatId: 'hb-api-only',
    at: '2026-12-22T20:46:00.000Z',
    type: 'public-action-confirmed',
    description: 'An API-only comment readback claimed verified.',
    details: {
      actionId: 'comment-api-only',
      actionKind: 'ordinary-comment',
      attempted: true,
      publicReadbackStatus: 'visible',
      publicReadbackVisible: true,
      publicVerificationStatus: 'verified',
      renderedVerificationStatus: 'verified',
      readbackSource: 'api-only',
      remoteId: 'comment-api-only',
      verificationRequired: true
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-api-only',
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'hb-api-only:workflow-report',
      heartbeatId: 'hb-api-only',
      at: '2026-12-22T20:46:00.000Z',
      type: 'heartbeat-report-updated',
      description: 'Workflow report with nested public action.',
      details: { publicActionEvent: actionEvent }
    })]
  });
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.commentsVerified, 0);
  assert.equal(report.counts.commentActionsNotVerified, 1);
  assert.equal(report.publicActionReadbacks[0].publicVerificationStatus, 'unverified');
  assert.match(formatHeartbeatReport(report), /rendered badge evidence not available/u);
});


test('API-only public profile listing does not substitute for rendered public visibility', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-legacy-direct-api-only',
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: 'hb-legacy-direct-api-only:public-action:post-1',
      heartbeatId: 'hb-legacy-direct-api-only',
      at: '2026-12-22T20:46:00.000Z',
      type: 'public-action-confirmed',
      description: 'A legacy direct event claimed a verified post without badge evidence.',
      details: {
        actionId: 'post-1',
        actionKind: 'post',
        attempted: true,
        publicReadbackStatus: 'visible',
        publicReadbackVisible: true,
        publicVerificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        profileListed: true,
        renderedListed: null,
        profileReadbackSource: 'public-profile-api-only-fallback',
        resolution: 'visible'
      }
    })]
  });
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.postsVisible, 0);
  assert.equal(report.counts.postsVerified, 0);
  assert.equal(report.counts.postsVisibleButUnverified, 0);
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.publicActionReadbacks[0].publicVerificationStatus, 'unverified');
  assert.match(formatHeartbeatReport(report), /rendered badge evidence not available/u);
});

test('an exact rendered comment card counts as published while an API-only post remains unconfirmed', () => {
  const heartbeatId = 'hb-badge-without-listing';
  const comment = createHeartbeatEvent({
    id: heartbeatId + ':comment', heartbeatId, at: '2026-12-22T20:46:00.000Z',
    type: 'public-action-confirmed', description: 'Page-only comment badge.',
    details: {
      actionId: 'page-only-comment', actionKind: 'ordinary-comment', attempted: true,
      publicReadbackStatus: 'visible', publicReadbackVisible: true,
      publicVerificationStatus: 'verified', renderedVerificationStatus: 'verified',
      remoteId: 'page-only-comment-id', threadListed: true,
      readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
      renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'page-only-comment-id', found: true, verified: true }
    }
  });
  const post = createHeartbeatEvent({
    id: heartbeatId + ':post', heartbeatId, at: '2026-12-22T20:46:00.000Z',
    type: 'public-action-confirmed', description: 'Profile API-only post listing.',
    details: {
      actionId: 'api-only-post', actionKind: 'post', attempted: true,
      publicReadbackStatus: 'visible', publicReadbackVisible: true,
      publicVerificationStatus: 'verified', renderedVerificationStatus: 'verified',
      profileListed: true, renderedListed: true,
      profileReadbackSource: 'public-profile-api-only-fallback',
      renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true }
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId, startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z', status: 'completed-with-holds',
    events: [comment, post]
  });
  assert.equal(report.counts.publicActionsConfirmed, 1,
    'only the exact rendered public comment card proves publication');
  assert.equal(report.counts.commentsConfirmed, 1);
  assert.equal(report.counts.commentsVerified, 0);
  assert.equal(report.counts.postsVerified, 0);
  assert.equal(report.counts.postsVisible, 0,
    'API-only profile data does not prove that the post is publicly visible');
  assert.equal(report.counts.postsVisibleButUnverified, 0);
  assert.equal(report.counts.commentActionsNotVerified, 1,
    'publication is confirmed while the separate badge-verification metric remains unverified');
  assert.equal(report.outcome, 'FAIL');
});

test('rendered comment badges accept exact thread-retry and confirmed profile-parent listing evidence', () => {
  const heartbeatId = 'hb-comment-readback-alternate-sources';
  const events = [
    createHeartbeatEvent({
      id: heartbeatId + ':profile-parent',
      heartbeatId,
      at: '2026-12-23T02:10:00.000Z',
      type: 'public-action-confirmed',
      description: 'Profile comment listing confirms the exact parent relation and rendered badge.',
      details: {
        actionId: 'profile-parent-comment',
        actionKind: 'ordinary-comment',
        attempted: true,
        publicReadbackStatus: 'visible',
        publicReadbackVisible: true,
        publicVerificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        profileListed: true,
        parentRelationConfirmed: true,
        readbackSource: 'public-agent-profile-comments+rendered-public-post-page',
        remoteId: 'profile-parent-comment-id',
        renderedBadgeEvidence: {
          source: 'public-post-page-html',
          commentId: 'profile-parent-comment-id',
          found: true,
          verified: true
        },
        verificationRequired: true
      }
    }),
    createHeartbeatEvent({
      id: heartbeatId + ':thread-retry',
      heartbeatId,
      at: '2026-12-23T02:10:01.000Z',
      type: 'public-action-confirmed',
      description: 'The delayed exact-thread read confirms the comment and rendered badge.',
      details: {
        actionId: 'thread-retry-comment',
        actionKind: 'notification-reply',
        attempted: true,
        publicReadbackStatus: 'visible',
        publicReadbackVisible: true,
        publicVerificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments-retry+rendered-public-post-page',
        remoteId: 'thread-retry-comment-id',
        renderedBadgeEvidence: {
          source: 'public-post-page-html',
          commentId: 'thread-retry-comment-id',
          found: true,
          verified: true
        },
        verificationRequired: true
      }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: '2026-12-23T02:09:00.000Z',
    updatedAt: '2026-12-23T02:10:02.000Z',
    status: 'completed',
    events
  });
  assert.equal(report.counts.publicActionsConfirmed, 2);
  assert.equal(report.counts.commentsVerified, 2);
  assert.equal(report.counts.commentActionsNotVerified, 0);
});

test('heartbeat report expands up to three per-action readbacks from one durable report event', () => {
  const heartbeatId = 'hb-multiple-public-readbacks';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':workflow-report-updated',
      heartbeatId,
      at: '2026-12-22T20:46:00.000Z',
      type: 'heartbeat-report-updated',
      description: 'Durable report updated.',
      details: {
        publicActionEvents: [
          {
            id: heartbeatId + ':public-action:verified-one',
            heartbeatId,
            at: '2026-12-22T20:46:00.000Z',
            type: 'public-action-confirmed',
            description: 'Verified public comment.',
            details: {
              actionId: 'verified-one',
              actionKind: 'ordinary-comment',
              attempted: true,
              publicReadbackStatus: 'visible',
              publicReadbackVisible: true,
              publicVerificationStatus: 'verified',
              renderedVerificationStatus: 'verified',
              remoteId: 'comment-remote-verified-one',
              threadListed: true,
              readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
              renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'comment-remote-verified-one', found: true, verified: true },
              verificationRequired: true
            }
          },
          {
            id: heartbeatId + ':public-action:recovery-unverified-three',
            heartbeatId,
            at: '2026-12-22T20:46:00.000Z',
            type: 'public-action-readback-updated',
            description: 'Readback-only recovery found a visible but unverified comment.',
            details: {
              actionId: 'recovery-unverified-three',
              actionKind: 'thread-participation',
              attempted: false, remoteId: 'recovery-unverified-three', threadListed: true,
              readbackOnlyRecovery: true,
              publicReadbackStatus: 'visible-unverified',
              publicReadbackVisible: true,
              publicVerificationStatus: 'unverified',
              renderedVerificationStatus: 'unverified',
              renderedBadgeEvidence: { source: 'public-post-page-html', found: true, verified: false },
              verificationRequired: true
            }
          },
          {
            id: heartbeatId + ':public-action:recovery-pending-four',
            heartbeatId,
            at: '2026-12-22T20:46:00.000Z',
            type: 'public-action-readback-updated',
            description: 'Readback-only recovery remains pending.',
            details: {
              actionId: 'recovery-pending-four',
              actionKind: 'ordinary-comment',
              attempted: false,
              readbackOnlyRecovery: true,
              publicReadbackStatus: 'readback-pending',
              publicReadbackVisible: false,
              publicVerificationStatus: 'unknown',
              renderedVerificationStatus: 'unknown',
              verificationRequired: true
            }
          }
        ]
      }
    })]
  });
  assert.equal(report.publicActionReadbacks.length, 3);
  assert.equal(report.counts.publicActionsAttempted, 1, 'readback-only recovery must not count as a new submission');
  assert.equal(report.counts.publicActionsVisible, 2);
  assert.equal(report.counts.publicActionsConfirmed, 1);
  assert.equal(report.visibleButUnverifiedActions.length, 1);
  assert.deepEqual(report.visibleButUnverifiedActions.map(item => item.actionId), ['recovery-unverified-three']);
  assert.match(formatHeartbeatReport(report), /verified-one/u);
  assert.match(formatHeartbeatReport(report), /recovery-unverified-three/u);
  assert.equal(report.heldPublicActions.length, 2);
  assert.deepEqual(report.heldPublicActions.map(item => item.actionId),
    ['recovery-unverified-three', 'recovery-pending-four']);
  assert.match(formatHeartbeatReport(report), /recovery-pending-four/u);
});

test('a publicly visible comment without a green badge remains held and blocks PASS', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-visible-unverified-comment',
    startedAt: '2026-12-17T19:15:00.000Z',
    updatedAt: '2026-12-17T19:16:00.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: 'visible-unverified-comment', heartbeatId: 'hb-visible-unverified-comment',
      at: '2026-12-17T19:16:00.000Z', type: 'public-action-confirmed',
      description: 'The comment is publicly visible; its missing badge is separate metadata.',
      details: {
        actionKind: 'thread-participation', actionId: 'thread-comment-1',
        attempted: true, confirmed: true, visible: true,
        remoteId: 'thread-comment-1', threadListed: true,
        publicReadbackVisible: true, publicReadbackStatus: 'visible-unverified',
        resolution: 'visible', verificationRequired: true,
        verificationStatus: 'quarantined', publicVerificationStatus: 'pending',
        verificationReason: 'force-direction-ambiguous',
        verificationAttemptCount: 0, answerSubmissionAttempted: false
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.commentsVisible, 1);
  assert.equal(report.counts.commentsConfirmed, 0);
  assert.equal(report.counts.commentsVerified, 0);
  assert.equal(report.counts.commentActionsNotVerified, 1);
  assert.equal(report.counts.verificationChallengeFailures, 0);
  assert.equal(report.counts.challengeCandidatesAbandoned, 1);
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.heldPublicActions.length, 1);
  assert.equal(report.heldPublicActions[0].actionId, 'thread-comment-1');
  assert.equal(report.visibleButUnverifiedActions.length, 1);
  assert.equal(report.visibleButUnverifiedActions[0].actionId, 'thread-comment-1');
  assert.match(formatHeartbeatReport(report), /PUBLIC ACTIONS VISIBLE BUT UNVERIFIED — HELD/u);
  assert.match(formatHeartbeatReport(report), /comments verified: 0/u);
  assert.match(formatHeartbeatReport(report), /comment actions not verified: 1/u);
});


test('a passed submission with missing public badge readback is not mislabeled as a challenge failure', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-submission-passed-badge-unavailable',
    startedAt: '2026-12-18T20:45:00.000Z',
    updatedAt: '2026-12-18T20:47:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'submission-passed-public-badge-missing',
      heartbeatId: 'hb-submission-passed-badge-unavailable',
      at: '2026-12-18T20:46:00.000Z',
      type: 'public-action-attempted',
      description: 'Moltbook accepted the reply and submission verification passed, but public badge readback did not confirm it.',
      details: {
        actionKind: 'notification-reply', attempted: false, confirmed: false,
        resolution: 'uncertain', verificationRequired: true,
        verificationStatus: 'verified', publicVerificationStatus: 'unknown',
        publicReadbackVisible: false, publicReadbackStatus: 'not-visible'
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.commentActionsNotVerified, 1,
    'the attempted reply lacks exact rendered badge/readback proof even though its challenge passed');
  assert.equal(report.counts.verificationChallengeFailures, 0);
  assert.match(formatHeartbeatReport(report), /comment actions not verified: 1/u);
});

test('a failed challenge fails the heartbeat even when another comment is publicly visible', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-challenge-and-comment',
    startedAt: '2026-12-15T15:15:00.000Z',
    updatedAt: '2026-12-15T15:16:00.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: 'challenge-failed-with-comment', heartbeatId: 'hb-challenge-and-comment',
        at: '2026-12-15T15:15:20.000Z', type: 'public-action-held',
        description: 'One challenge was safely held.',
        details: {
          actionKind: 'notification-reply', attempted: true, confirmed: false,
          verificationRequired: true, verificationStatus: 'failed',
          verificationAttemptCount: 1, answerSubmissionAttempted: true,
          verificationReason: 'moltbook-rejected-verification'
        }
      }),
      createHeartbeatEvent({
        id: 'comment-visible-after-hold', heartbeatId: 'hb-challenge-and-comment',
        at: '2026-12-15T15:15:50.000Z', type: 'public-action-confirmed',
        description: 'A separate community comment was confirmed visible.',
        details: {
          actionKind: 'ordinary-comment', attempted: true, confirmed: true,
          remoteId: 'separate-community-comment', threadListed: true,
          resolution: 'visible', verificationRequired: false,
          verificationStatus: 'not-required', publicVerificationStatus: 'not-required'
        }
      })
    ]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.commentsVisible, 1);
  assert.equal(report.counts.commentsConfirmed, 0);
});


test('rejected drafts held as unfinished work cannot receive PASS', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'heartbeat-draft-failure',
    startedAt: '2026-12-16T02:15:00.000Z',
    updatedAt: '2026-12-16T02:18:00.000Z',
    finishedAt: '2026-12-16T02:18:00.000Z',
    status: 'completed-with-holds',
    events: [
      { id: 'research-a', heartbeatId: 'heartbeat-draft-failure', at: '2026-12-16T02:16:00.000Z', type: 'research-profile-completed', description: 'Profile A research completed.', details: { profile: 'a', summary: { discussionsFound: 5, initialThreadsChecked: 3, initialCommentsQueued: 0, initialCommentsSkipped: 3, initialCommentsDraftFailures: 3 } } },
      { id: 'notification-warning', heartbeatId: 'heartbeat-draft-failure', at: '2026-12-16T02:17:00.000Z', type: 'research-warning', description: 'Notification check warning: A reply draft was rejected (ai-provider-error) and recorded.', details: { warning: true } }
    ]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.initialCommentsDraftFailures, 3);
  assert.equal(report.counts.notificationDraftFailures, 1);
  assert.ok(report.problems.some(problem => problem.includes('3 initial discussion comment draft(s) were rejected')));
  assert.ok(report.problems.some(problem => problem.includes('3 initial discussion comment draft(s) were rejected')));
});


test('every genuine error receives a stable code, child-simple explanation and next step', () => {
  const events = [
    createHeartbeatEvent({
      id: 'db-fault', heartbeatId: 'hb-error-catalogue',
      at: '2026-12-17T22:15:10.000Z', type: 'error-detected',
      description: 'A database operation failed.',
      details: { error: true, errorCode: 'D1_ERROR', task: 'saved heartbeat data' }
    }),
    createHeartbeatEvent({
      id: 'research-fault', heartbeatId: 'hb-error-catalogue',
      at: '2026-12-17T22:15:20.000Z', type: 'research-profile-failed',
      description: 'Profile B research failed.',
      details: { profile: 'b', status: 'failed' }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-error-catalogue',
    startedAt: '2026-12-17T22:15:00.000Z',
    updatedAt: '2026-12-17T22:16:00.000Z',
    status: 'completed-with-holds',
    events
  });
  assert.equal(report.errorDetails.length, 2);
  assert.equal(report.errorDetails[0].errorCode, 'RST-DB-001');
  assert.equal(report.errorDetails[0].errorDescription, 'Rusty could not read or save his saved work.');
  assert.equal(report.errorDetails[0].affectedTask, 'saved heartbeat data');
  assert.equal(report.errorDetails[0].resolutionStatus, 'open');
  assert.match(report.errorDetails[0].nextStep, /saved work can be read or saved/);
  assert.equal(report.errorDetails[1].errorCode, 'RST-RUN-004');
  assert.equal(report.errorDetails[1].errorDescription, 'Rusty could not finish this research task.');
  assert.match(formatHeartbeatReport(report), /RST-DB-001: Rusty could not read or save his saved work/);
  assert.match(formatHeartbeatReport(report), /Affects: saved heartbeat data/);
  assert.match(formatHeartbeatReport(report), /Next:/);
});

test('unknown genuine errors are labelled unknown instead of being given a guessed cause', () => {
  const event = createHeartbeatEvent({
    id: 'unknown-fault', heartbeatId: 'hb-unknown-error',
    at: '2026-12-17T22:15:10.000Z', type: 'error-detected',
    description: 'A fault was detected.',
    details: { error: true, sourceErrorCode: 'UNRECOGNISED_PROVIDER_CODE' }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-unknown-error',
    startedAt: '2026-12-17T22:15:00.000Z',
    updatedAt: '2026-12-17T22:16:00.000Z',
    status: 'failed',
    events: [event]
  });
  assert.equal(report.errorDetails[0].errorCode, 'RST-UNK-001');
  assert.equal(report.errorDetails[0].errorCategory, 'unknown');
  assert.equal(report.errorDetails[0].errorDescription, 'Something went wrong, but the cause is not known yet.');
  assert.match(report.errorDetails[0].nextStep, /cause needs checking/);
});


test('a rejected Moltbook verification answer has its own clear error code', () => {
  const event = createHeartbeatEvent({
    id: 'verification-rejected', heartbeatId: 'hb-verification-rejected',
    at: '2026-12-17T22:15:30.000Z', type: 'error-detected',
    description: 'Moltbook rejected a verification answer.',
    details: { reason: 'verification-answer-rejected', task: 'verification challenge' }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-verification-rejected',
    startedAt: '2026-12-17T22:15:00.000Z',
    updatedAt: '2026-12-17T22:16:00.000Z',
    status: 'failed',
    events: [event]
  });
  assert.equal(report.errorDetails.length, 1);
  assert.equal(report.errorDetails[0].errorCode, 'RST-VER-001');
  assert.equal(report.errorDetails[0].errorDescription, "Moltbook said Rusty's verification answer was wrong.");
  assert.equal(report.errorDetails[0].affectedTask, 'verification challenge');
  assert.match(report.errorDetails[0].nextStep, /safely held/);
});


test('Workers AI daily allowance warning is visible and a held heartbeat reports FAIL', () => {
  const event = createHeartbeatEvent({
    id: 'ai-daily-limit', heartbeatId: 'hb-ai-lane-limit',
    at: '2026-12-17T22:15:30.000Z', type: 'worker-step-finished',
    description: 'A writing job was safely deferred until the daily reset.',
    details: {
      reason: 'ai-post-daily-neuron-quota-exhausted',
      jobKind: 'original-post',
      status: 'deferred'
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-ai-lane-limit',
    startedAt: '2026-12-17T22:15:00.000Z',
    updatedAt: '2026-12-17T22:16:00.000Z',
    status: 'completed-with-holds',
    events: [event]
  });
  assert.equal(report.counts.errors, 0);
  assert.equal(report.counts.resourceWarnings, 1);
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.resourceWarnings[0].errorCode, 'RST-RES-005');
  assert.match(report.resourceWarnings[0].errorDescription, /free writing allowance/);
  assert.match(report.resourceWarnings[0].nextStep, /keep doing other safe work/);
  assert.match(formatHeartbeatReport(report), /RESOURCE WARNINGS/);
  assert.match(formatHeartbeatReport(report), /RST-RES-005/);
});


test('warning-level public profile resource exhaustion is reported as a warning, not a genuine error', () => {
  const heartbeatId = 'hb-profile-resource-warning';
  const wakeSlot = '2026-12-27T01:15:00.000Z';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: wakeSlot,
    updatedAt: '2026-12-27T01:16:00.000Z',
    finishedAt: '2026-12-27T01:16:00.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':profile-read-budget',
      heartbeatId,
      at: '2026-12-27T01:16:00.000Z',
      type: 'error-detected',
      description: 'The public profile check used its bounded request allowance.',
      details: {
        error: true,
        errorCode: 'RST-RES-002',
        errorCategory: 'resource',
        severity: 'warning',
        reason: 'public-profile-check-request-budget-exhausted',
        affectedTask: 'public profile check',
        retryable: true,
        wakeSlot
      }
    })]
  });
  assert.equal(report.outcome, 'PASS');
  assert.equal(report.counts.errors, 0);
  assert.equal(report.resourceWarnings.length, 1);
  assert.equal(report.resourceWarnings[0].errorCode, 'RST-RES-002');
  assert.equal(report.scheduledWakes[0].errors, 0);
});


test('stable D1 row-write error codes keep their simple description in reports', () => {
  const description = "Rusty has used all of today's free database saves. This wake has stopped; Rusty remains online.";
  const event = createHeartbeatEvent({
    id: 'd1-row-write-limit',
    heartbeatId: 'hb-d1-row-write-limit',
    at: '2026-12-17T23:00:00.000Z',
    type: 'error-detected',
    description: 'A D1 daily row-write limit was confirmed.',
    details: {
      error: true,
      errorCode: 'RST-RES-004',
      errorDescription: description,
      errorCategory: 'resource',
      nextStep: 'Rusty will wait until the daily allowance resets.'
    }
  });
  assert.equal(event.details.errorCode, 'RST-RES-004');
  assert.equal(event.details.errorDescription, description);
  assert.equal(event.details.errorCategory, 'resource');
});


test('green public Verified badge is required and counted as the successful outcome', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-green-verified-badge',
    startedAt: '2026-12-18T15:45:00.000Z',
    updatedAt: '2026-12-18T15:47:00.000Z',
    finishedAt: '2026-12-18T15:47:00.000Z',
    status: 'completed',
    events: [
      createHeartbeatEvent({
        id: 'verified-comment', heartbeatId: 'hb-green-verified-badge',
        at: '2026-12-18T15:46:00.000Z', type: 'public-action-confirmed',
        description: 'The public comment is visible with Moltbook Verified badge.',
        details: {
          actionKind: 'ordinary-comment', attempted: true, confirmed: true,
          resolution: 'visible', verificationRequired: true,
          verificationStatus: 'verified', publicVerificationStatus: 'verified',
          renderedVerificationStatus: 'verified',
          remoteId: 'comment-remote-verified-comment',
          threadListed: true,
          readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
          renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'comment-remote-verified-comment', found: true, verified: true }
        }
      }),
      createHeartbeatEvent({
        id: 'verified-post', heartbeatId: 'hb-green-verified-badge',
        at: '2026-12-18T15:47:00.000Z', type: 'public-action-confirmed',
        description: 'The public post is visible with Moltbook Verified badge.',
        details: {
          actionKind: 'post', attempted: true, confirmed: true,
          resolution: 'visible', verificationRequired: true,
          verificationStatus: 'verified', publicVerificationStatus: 'verified',
          renderedVerificationStatus: 'verified',
          profileListed: true, renderedListed: true,
          profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
          renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true }
        }
      })
    ]
  });
  assert.equal(report.outcome, 'PASS');
  assert.equal(report.counts.publicActionsVisible, 2);
  assert.equal(report.counts.publicActionsConfirmed, 2);
  assert.equal(report.counts.commentsVisible, 1);
  assert.equal(report.counts.commentsConfirmed, 1);
  assert.equal(report.counts.commentsVerified, 1);
  assert.equal(report.counts.postsVisible, 1);
  assert.equal(report.counts.postsConfirmed, 1);
});


test('only known follow actions are exempt from the public challenge badge requirement', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-known-follow-only',
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: 'follow-confirmed', heartbeatId: 'hb-known-follow-only',
        at: '2026-12-22T20:45:30.000Z', type: 'public-action-confirmed',
        description: 'The public follow action was confirmed.',
        details: {
          actionId: 'follow-1', actionKind: 'follow-agent', attempted: true,
          wakeSlot: '2026-12-22T20:45:00.000Z',
          followingListed: true,
          publicReadbackStatus: 'visible', publicReadbackVisible: true, followingListed: true,
          publicVerificationStatus: 'not-required'
        }
      }),
      createHeartbeatEvent({
        id: 'unknown-public-action', heartbeatId: 'hb-known-follow-only',
        at: '2026-12-22T20:46:00.000Z', type: 'public-action-confirmed',
        description: 'An unclassified public action was reported as confirmed.',
        details: {
          actionId: 'unknown-1', actionKind: 'unknown-action', attempted: true,
          wakeSlot: '2026-12-22T20:45:00.000Z',
          publicReadbackStatus: 'visible', publicReadbackVisible: true,
          publicVerificationStatus: 'not-required'
        }
      })
    ]
  });
  assert.equal(report.counts.publicActionsVisible, 1,
    'the follow has exact listing evidence; the unknown action does not');
  assert.equal(report.counts.publicActionsConfirmed, 1);
  assert.equal(report.scheduledWakes[0].publicActionsConfirmed, 1);
  assert.equal(report.scheduledWakes[0].publicActionsPendingVerification, 0);
  assert.equal(report.outcome, 'FAIL', 'unknown action kinds must not be silently counted as confirmed');
  assert.equal(report.counts.commentActionsNotVerified, 0);
});

test('notification replies require a green badge for PASS; visible unverified replies remain held', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-notification-verification-field',
    startedAt: '2026-12-18T17:15:00.000Z',
    updatedAt: '2026-12-18T17:17:00.000Z',
    finishedAt: '2026-12-18T17:17:00.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: 'notification-reply-verified', heartbeatId: 'hb-notification-verification-field',
        at: '2026-12-18T17:16:00.000Z', type: 'public-action-confirmed',
        description: 'A notification reply is visible and carries the green Verified badge.',
        details: {
          wakeSlot: '2026-12-18T17:15:00.000Z',
          actionKind: 'notification-reply', attempted: true, confirmed: true,
          resolution: 'visible', verificationRequired: true,
          verificationStatus: 'verified', publicVerificationStatus: 'verified',
          renderedVerificationStatus: 'verified',
          remoteId: 'comment-remote-notification-verified',
          threadListed: true,
          readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
          renderedBadgeEvidence: { source: 'public-post-page-html', commentId: 'comment-remote-notification-verified', found: true, verified: true }
        }
      }),
      createHeartbeatEvent({
        id: 'notification-reply-held', heartbeatId: 'hb-notification-verification-field',
        at: '2026-12-18T17:17:00.000Z', type: 'public-action-confirmed',
        description: 'A notification reply is visible but its public badge remains unresolved.',
        details: {
          wakeSlot: '2026-12-18T17:15:00.000Z',
          actionKind: 'notification-reply', attempted: true, confirmed: true,
          resolution: 'visible', verificationRequired: true,
          verificationStatus: 'verified', publicVerificationStatus: 'quarantined',
          remoteId: 'comment-remote-notification-pending', threadListed: true
        }
      }),
      createHeartbeatEvent({
        id: 'notification-reply-missing-public-proof', heartbeatId: 'hb-notification-verification-field',
        at: '2026-12-18T17:17:30.000Z', type: 'public-action-confirmed',
        description: 'Submission passed, but no public badge readback was saved.',
        details: {
          wakeSlot: '2026-12-18T17:15:00.000Z',
          actionKind: 'notification-reply', attempted: true, confirmed: true,
          resolution: 'visible', verificationRequired: true, verificationStatus: 'verified'
        }
      })
    ]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.publicActionsVisible, 2);
  assert.equal(report.counts.publicActionsConfirmed, 1);
  assert.equal(report.counts.commentsVerified, 1);
  assert.equal(report.counts.notificationRepliesConfirmed, 1);
  assert.equal(report.counts.commentActionsNotVerified, 2,
    'both the visible badge-pending reply and the unlisted reply lack complete badge proof; only exact public listing counts as publication');
  assert.equal(report.scheduledWakes[0].publicActionsAttempted, 3);
  assert.equal(report.scheduledWakes[0].publicActionsConfirmed, 2);
  assert.equal(report.counts.heldItems, 2);
  assert.equal(report.heldPublicActions.length, 2);
  assert.equal(report.scheduledWakes[0].publicActionsHeld, 2,
    'both visible-but-unverified and unlisted replies remain held');
});


test('Workflow-nested visible reply remains held until its green badge is confirmed', () => {
  const heartbeatId = 'hb-workflow-nested-public-action';
  const wakeSlot = '2026-12-25T00:15:00.000Z';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: wakeSlot,
    updatedAt: '2026-12-25T00:17:33.000Z',
    finishedAt: '2026-12-25T00:17:33.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':workflow-report-updated',
      heartbeatId,
      at: '2026-12-25T00:17:33.000Z',
      type: 'heartbeat-report-updated',
      description: 'The Workflow report includes one public notification reply.',
      details: {
        workerRunId: heartbeatId,
        wakeSlot,
        workflow: true,
        workflowSummary: {
          workProfile: 'a',
          workflowStatus: 'incomplete',
          workflowStepCount: 30,
          publicWrites: 1,
          researchStepStatus: 'incomplete'
        },
        publicActionEvent: {
          id: heartbeatId + ':public-action:notification-reply-1',
          heartbeatId,
          at: '2026-12-25T00:16:23.000Z',
          type: 'public-action-held',
          description: 'The reply is visible but its rendered green Verified badge is not confirmed.',
          details: {
            actionId: 'notification-reply:notification-reply-1',
            jobId: 'notification-reply:notification-reply-1',
            actionKind: 'notification-reply',
            attempted: true,
            publicReadbackStatus: 'visible-unverified',
            publicReadbackVisible: true,
            publicVerificationStatus: 'unverified',
            renderedVerificationStatus: 'unknown',
            renderedBadgeEvidence: {
              source: 'public-post-page-html',
              found: false,
              verified: false
            },
            remoteId: 'remote-comment-1',
            threadListed: true,
            verificationRequired: true
          }
        }
      }
    })]
  });
  assert.equal(report.counts.publicActionsAttempted, 1);
  assert.equal(report.counts.publicActionsVisible, 1);
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.notificationsReplied, 1);
  assert.equal(report.counts.notificationRepliesConfirmed, 0, 'badge-unverified visibility is not confirmation');
  assert.equal(report.counts.notificationRepliesVerified, 0, 'missing rendered green badge is not verified');
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.heldPublicActions.length, 1);
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.scheduledWakes.length, 1);
  assert.equal(report.scheduledWakes[0].publicActionsAttempted, 1);
  assert.equal(report.scheduledWakes[0].publicActionsVisible, 1);
  assert.equal(report.scheduledWakes[0].publicActionsConfirmed, 0);
  assert.equal(report.scheduledWakes[0].publicActionsPendingVerification, 1);
  const formatted = formatHeartbeatReport(report);
  assert.match(formatted, /Notification replies publicly visible \(including unverified\): 1; Verified: 0/u);
  assert.match(formatted, /notification replies confirmed: 0/u);
});



test('notification reply verified count requires exact rendered green badge evidence', () => {
  const heartbeatId = 'hb-notification-reply-rendered-badge';
  const remoteId = 'verified-notification-reply-remote';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: '2026-12-25T00:15:00.000Z',
    updatedAt: '2026-12-25T00:17:33.000Z',
    finishedAt: '2026-12-25T00:17:33.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':public-action:verified-reply',
      heartbeatId,
      at: '2026-12-25T00:16:23.000Z',
      type: 'public-action-confirmed',
      description: 'The reply is publicly visible and its exact rendered green badge is confirmed.',
      details: {
        actionId: 'notification-reply:verified-reply',
        actionKind: 'notification-reply',
        attempted: true,
        confirmed: true,
        visible: true,
        publicReadbackStatus: 'visible',
        publicReadbackVisible: true,
        publicVerificationStatus: 'verified',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html',
          found: true,
          verified: true,
          commentId: remoteId
        },
        remoteId,
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        verificationRequired: true
      }
    })]
  });

  assert.equal(report.counts.notificationRepliesConfirmed, 1);
  assert.equal(report.counts.notificationRepliesVerified, 1);
});

test('Workflow public action history drives exact report counts and corrects a stale last-job pointer', () => {
  const heartbeatId = 'hb-workflow-action-history';
  const wakeSlot = '2026-12-27T01:15:00.000Z';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: wakeSlot,
    updatedAt: '2026-12-27T01:17:30.000Z',
    finishedAt: '2026-12-27T01:17:30.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':workflow-report-updated',
      heartbeatId,
      at: '2026-12-27T01:17:30.000Z',
      type: 'heartbeat-report-updated',
      description: 'The Workflow saved exact public action evidence.',
      details: {
        workerRunId: heartbeatId,
        wakeSlot,
        workflow: true,
        workflowSummary: {
          workProfile: 'a',
          workflowStatus: 'completed-with-holds',
          workflowStepCount: 32,
          publicWrites: 1,
          publicActionJobId: 'thread-wrong-held-job',
          publicActionEvidenceHistory: [
            {
              actionId: 'notification-reply:prior-visible',
              jobId: 'notification-reply:prior-visible',
              actionKind: 'notification-reply',
              attempted: false,
              readbackOnlyRecovery: true,
              publicWrites: 0,
              publicReadbackStatus: 'visible-unverified',
              publicReadbackVisible: true,
              publicVerificationStatus: 'unverified',
              challengeVerificationStatus: 'quarantined',
              badgeObservationStatus: 'not-observed',
              renderedVerificationStatus: 'unknown',
              renderedBadgeEvidence: { source: 'public-post-page-html', found: false, verified: false },
              readbackSource: 'anonymous-public-thread-comments',
              threadListed: true,
              remoteId: 'remote-prior-visible',
              verificationRequired: true,
              resolution: 'uncertain'
            },
            {
              actionId: 'thread-real-public-write',
              jobId: 'thread-real-public-write',
              actionKind: 'thread-participation',
              attempted: true,
              readbackOnlyRecovery: false,
              publicWrites: 1,
              publicReadbackStatus: 'visible-unverified',
              publicReadbackVisible: true,
              publicVerificationStatus: 'unverified',
              challengeVerificationStatus: 'quarantined',
              badgeObservationStatus: 'not-observed',
              renderedVerificationStatus: 'unknown',
              renderedBadgeEvidence: { source: 'public-post-page-html', found: false, verified: false },
              readbackSource: 'anonymous-public-thread-comments',
              threadListed: true,
              remoteId: 'remote-new-comment',
              verificationRequired: true,
              resolution: 'uncertain'
            }
          ]
        }
      }
    })]
  });

  assert.equal(report.counts.publicActionsAttempted, 1);
  assert.equal(report.counts.publicActionsVisible, 2);
  assert.equal(report.counts.publicActionsConfirmed, 0,
    'public visibility without rendered badge proof is not confirmation');
  assert.equal(report.counts.commentActionsAttempted, 1);
  assert.equal(report.counts.commentsVisible, 2);
  assert.equal(report.counts.commentsVerified, 0);
  assert.equal(report.workflowSummary.publicActionJobId, 'thread-real-public-write',
    'the report points to the last action actually attempted, not a later held job');
  assert.equal(report.scheduledWakes[0].publicActionsAttempted, 1);
  assert.equal(report.scheduledWakes[0].publicActionsVisible, 2);
  assert.equal(report.scheduledWakes[0].publicActionsPendingVerification, 2);
  assert.equal(report.scheduledWakes[0].publicActionsReadbackOnly, 1);
  assert.equal(report.outcome, 'FAIL');
});


test('readback-only visible-but-unverified recovery remains held without a new public attempt', () => {
  const heartbeatId = 'hb-readback-only-recovery';
  const wakeSlot = '2026-12-25T00:15:00.000Z';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: wakeSlot,
    updatedAt: '2026-12-25T00:17:33.000Z',
    finishedAt: '2026-12-25T00:17:33.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':workflow-report-updated',
      heartbeatId,
      at: '2026-12-25T00:17:33.000Z',
      type: 'heartbeat-report-updated',
      description: 'A previously submitted reply was checked without resubmitting it.',
      details: {
        workerRunId: heartbeatId,
        wakeSlot,
        workflow: true,
        workflowSummary: { workProfile: 'a', workflowStatus: 'incomplete', workflowStepCount: 30 },
        publicActionEvent: {
          id: heartbeatId + ':public-action:prior-reply',
          heartbeatId,
          at: '2026-12-25T00:16:23.000Z',
          type: 'public-action-held',
          description: 'The earlier reply is visible but not Verified.',
          details: {
            actionId: 'notification-reply:prior-reply',
            actionKind: 'notification-reply',
            remoteId: 'prior-reply-remote', threadListed: true,
            attempted: false,
            readbackOnlyRecovery: true,
            publicReadbackStatus: 'visible-unverified',
            publicReadbackVisible: true,
            publicVerificationStatus: 'unverified',
            renderedVerificationStatus: 'unknown',
            verificationRequired: true
          }
        }
      }
    })]
  });
  const wake = report.scheduledWakes[0];
  assert.equal(wake.publicActionsAttempted, 0);
  assert.equal(wake.publicActionsVisible, 1);
  assert.equal(wake.publicActionsConfirmed, 0);
  assert.equal(wake.publicActionsPendingVerification, 1);
  assert.equal(wake.publicActionsReadbackOnly, 1);
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.heldPublicActions.length, 1);
  assert.equal(report.outcome, 'FAIL');
  const formatted = formatHeartbeatReport(report);
  assert.match(formatted, /0 attempted, 1 publicly visible, 0 publicly confirmed, 1 held, 1 badge metadata pending, 1 readback-only recovery/u);
});


test('a public POST followed by GET remains held until the green badge is confirmed', () => {
  const heartbeatId = 'hb-same-wake-post-readback';
  const wakeSlot = '2026-12-25T00:15:00.000Z';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: wakeSlot,
    updatedAt: '2026-12-25T00:17:33.000Z',
    finishedAt: '2026-12-25T00:17:33.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: heartbeatId + ':workflow-report-updated',
      heartbeatId,
      at: '2026-12-25T00:17:33.000Z',
      type: 'heartbeat-report-updated',
      description: 'A reply was submitted and then checked by GET-only readback in this wake.',
      details: {
        workerRunId: heartbeatId,
        wakeSlot,
        workflow: true,
        workflowSummary: { workProfile: 'a', workflowStatus: 'completed', workflowStepCount: 30 },
        publicActionEvent: {
          id: heartbeatId + ':public-action:same-wake-reply',
          heartbeatId,
          at: '2026-12-25T00:16:29.000Z',
          type: 'public-action-held',
          description: 'The reply is visible but its green Verified badge is not confirmed.',
          details: {
            actionId: 'notification-reply:same-wake-reply',
            actionKind: 'notification-reply',
            remoteId: 'same-wake-reply-remote', threadListed: true,
            attempted: true,
            readbackOnlyRecovery: false,
            publicReadbackStatus: 'visible-unverified',
            publicReadbackVisible: true,
            publicVerificationStatus: 'unverified',
            renderedVerificationStatus: 'unknown',
            verificationRequired: true
          }
        }
      }
    })]
  });
  const wake = report.scheduledWakes[0];
  assert.equal(wake.publicActionsAttempted, 1);
  assert.equal(wake.publicActionsVisible, 1);
  assert.equal(wake.publicActionsConfirmed, 0);
  assert.equal(wake.publicActionsPendingVerification, 1);
  assert.equal(wake.publicActionsReadbackOnly, 0);
  assert.equal(report.counts.publicActionsAttempted, 1);
  assert.equal(report.counts.commentActionsAttempted, 1);
  assert.equal(report.outcome, 'FAIL', 'public visibility without the green badge cannot receive PASS');
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.heldPublicActions.length, 1);
});

test('Workflow heartbeat reports reuse profile-check evidence and preserve unavailable notification values', () => {
  const heartbeatId = 'hb-profile-and-inbox-diagnostics';
  const wakeSlot = '2026-12-25T00:15:00.000Z';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: wakeSlot,
    updatedAt: '2026-12-25T00:17:33.000Z',
    finishedAt: '2026-12-25T00:17:33.000Z',
    status: 'completed-with-holds',
    events: [
      createHeartbeatEvent({
        id: heartbeatId + ':profile-check',
        heartbeatId,
        at: '2026-12-25T00:16:15.000Z',
        type: 'profile-check-completed',
        description: 'The anonymous public profile snapshot was read.',
        details: {
          workerRunId: heartbeatId,
          available: true,
          profileName: 'rustybollocks',
          publicRecentPostsCount: 20,
          publicRecentCommentsCount: 50,
          publicListedPostsCount: 20,
          publicListedCommentsCount: 50,
          publicListedVerifiedPostsCount: 0,
          publicListedVerifiedCommentsCount: 0,
          latestPublicPostId: 'latest-post-id',
          latestPublicPostAt: '2026-12-23T20:16:19.433Z',
          latestPublicCommentId: 'latest-comment-id',
          latestPublicCommentAt: '2026-12-24T22:16:14.086Z',
          publicActivitySnapshot: {
            source: 'anonymous-public-profile-api-posts-and-comments',
            checkedAt: '2026-12-25T00:16:15.386Z',
            publicProfileUrl: 'https://www.moltbook.com/u/rustybollocks',
            recentPosts: 20,
            recentComments: 50,
            postsReturnedByRenderedProfile: null,
            renderedProfileReadback: {
              attempted: true,
              status: 'parse-rejected',
              reason: 'rendered-profile-posts-tab-missing',
              htmlChars: 20002,
              postsParsed: 0
            },
            postsWithoutVisibleVerifiedMark: ['post-1', 'post-2'],
            postsSnapshotLimited: true,
            commentsSnapshotLimited: true,
            postsWithVerifiedStatus: 0,
            commentsWithVerifiedStatus: 0
          }
        }
      }),
      createHeartbeatEvent({
        id: heartbeatId + ':workflow-report',
        heartbeatId,
        at: '2026-12-25T00:17:33.000Z',
        type: 'heartbeat-report-updated',
        description: 'The Workflow report contains the notification and home activity status.',
        details: {
          workerRunId: heartbeatId,
          wakeSlot,
          workflow: true,
          workflowSummary: {
            workProfile: 'a',
            workflowStatus: 'incomplete',
            workflowStepCount: 30,
            notificationInboxReadStatus: 'available',
            notificationReplyJobsPersisted: 1,
            replyWorkPendingCount: 3,
            homeActivityStatus: 'deferred',
            homeActivityPostsAvailable: 0,
            notificationPageHasMore: true,
            notificationPageCursorStatus: 'held',
            postQueueStatus: 'more-pending'
          }
        }
      })
    ]
  });
  assert.equal(report.profileCheck.available, true);
  assert.equal(report.profileCheck.publicRecentPostsCount, 20);
  assert.equal(report.profileCheck.publicRecentCommentsCount, 50);
  assert.equal(report.profileCheck.publicListedVerifiedPostsCount, 0);
  assert.equal(report.profileCheck.publicActivitySnapshot.renderedProfileReadback.status, 'parse-rejected');
  assert.equal(report.profileCheck.publicActivitySnapshot.renderedProfileReadback.postsParsed, 0);
  assert.deepEqual(report.proof.workerRunIds, [heartbeatId]);
  const inbox = report.proof.notificationInboxDiagnostics[0];
  assert.equal(inbox.homeActivityReadStatus, 'deferred');
  assert.equal(inbox.homeActivityPostsAvailable, 0);
  assert.equal(inbox.pendingReplyWork, 3);
  assert.equal(inbox.pendingNotificationReplyJobs, 1);
  const formatted = formatHeartbeatReport(report);
  assert.match(formatted, /Public profile feed: 20 recent posts; 50 recent comments/u);
  assert.match(formatted, /Profile-list green Verified marks: 0 post\(s\); 0 comment\(s\)/u);
  assert.match(formatted, /Rendered public profile readback: parse-rejected \(rendered-profile-posts-tab-missing\); parsed posts: 0/u);
  assert.match(formatted, /home activity deferred \(0 posts\); saved reply work pending: 3; persisted reply jobs: 1/u);
  assert.match(formatted, /Notifications acknowledged after a reply: NOT AVAILABLE/u);
  assert.match(formatted, /Notifications safely retired without a reply: NOT AVAILABLE/u);
  assert.match(formatted, /Notifications that could not be safely retired: NOT AVAILABLE/u);
  assert.match(formatted, /not checked separately \(notification processing is reported above\)/u);
});

test('heartbeat reports scheduled-post QA categories, editorial scores and the resolved writer model', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-scheduled-post-diagnostics',
    startedAt: '2026-12-19T14:00:00.000Z',
    updatedAt: '2026-12-19T14:01:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'scheduled-post-diagnostic-step', heartbeatId: 'hb-scheduled-post-diagnostics',
      at: '2026-12-19T14:01:00.000Z', type: 'worker-step-finished',
      description: 'The scheduled post was held after editorial checks.',
      details: {
        scheduledPostQaFailures: {
          'editorial-personality-below-minimum': 1,
          'editorial-reader-value-below-minimum': 1
        },
        scheduledPostFailedCategories: { personality: 1, 'reader-value': 1 },
        scheduledPostEditorialScores: {
          originality: 2, specificity: 2, personality: 0, readerValue: 0, witAndEdge: 1
        },
        scheduledPostModel: '@cf/google/gemma-4-26b-a4b-it',
        scheduledPostModelSource: 'workers-ai-resolved-model'
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.deepEqual(report.counts.scheduledPostQaFailures, {
    'editorial-personality-below-minimum': 1,
    'editorial-reader-value-below-minimum': 1
  });
  assert.deepEqual(report.counts.scheduledPostFailedCategories, { personality: 1, 'reader-value': 1 });
  assert.deepEqual(report.counts.scheduledPostModels, ['@cf/google/gemma-4-26b-a4b-it']);
  assert.deepEqual(report.counts.scheduledPostEditorialScores, {
    originality: 2, specificity: 2, personality: 0, readerValue: 0, witAndEdge: 1
  });
});

test('a publicly visible post without a green badge remains held', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-visible-unverified-post',
    startedAt: '2026-12-18T16:00:00.000Z',
    updatedAt: '2026-12-18T16:01:00.000Z',
    status: 'completed',
    dailyActivity: fullCommentCapacityActivity({
      combinedCommentReplies: { used: 50, limit: 50, remaining: 0, publiclyVisible: 50, heldOrInvisible: 0 }
    }),
    socialPulse: { status: 'complete' },
    events: [createHeartbeatEvent({
      id: 'visible-unverified-post', heartbeatId: 'hb-visible-unverified-post',
      at: '2026-12-18T16:01:00.000Z', type: 'public-action-confirmed',
      description: 'The post is publicly visible; its missing badge is separate metadata.',
      details: {
        actionKind: 'post', attempted: true, confirmed: true, visible: true,
        remoteId: 'visible-unverified-post', profileListed: true, renderedListed: true,
        profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
        publicReadbackVisible: true, publicReadbackStatus: 'visible-unverified',
        resolution: 'visible', verificationRequired: true,
        verificationStatus: 'quarantined', publicVerificationStatus: 'pending',
        verificationReason: 'force-direction-ambiguous',
        verificationAttemptCount: 0, answerSubmissionAttempted: false
      }
    })]
  });
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.counts.postsVisible, 1);
  assert.equal(report.counts.postsVerified, 0);
  assert.equal(report.counts.postsVisibleButUnverified, 1);
  assert.equal(report.counts.postsConfirmed, 1);
  assert.equal(report.counts.verificationChallengeFailures, 0,
    'an abandoned candidate is not a rejected answer submission');
  assert.equal(report.counts.challengeCandidatesAbandoned, 1,
    'the abandoned challenge remains visible in the report');
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.heldPublicActions.length, 1);
});


test('latest heartbeat report reads one saved report without scanning its event history', async () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-latest',
    startedAt: '2026-12-19T16:15:00.000Z',
    updatedAt: '2026-12-19T16:16:00.000Z',
    status: 'completed-with-holds',
    events: []
  });
  let listCalls = 0;
  let eventReads = 0;
  const result = await readLatestHeartbeatReport({
    async listHeartbeatReports(limit) {
      listCalls += 1;
      assert.equal(limit, 1);
      return [report];
    },
    async listHeartbeatEvents() {
      eventReads += 1;
      throw new Error('latest report lookup must not scan event history');
    }
  });
  assert.equal(result.report.heartbeatId, 'hb-latest');
  assert.equal(result.text, formatHeartbeatReport(report));
  assert.equal(listCalls, 1);
  assert.equal(eventReads, 0);
});

test('latest heartbeat report returns null when no saved report exists', async () => {
  const result = await readLatestHeartbeatReport({
    async listHeartbeatReports(limit) {
      assert.equal(limit, 1);
      return [];
    }
  });
  assert.equal(result, null);
});


test('display-name repeats without a stable account ID are not reported as repeat people', () => {
  const heartbeatId = 'hb-social-display-only';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: '2026-12-20T09:15:00.000Z',
    updatedAt: '2026-12-20T09:16:00.000Z',
    status: 'completed',
    events: [
      createHeartbeatEvent({
        id: 'display-only-one', heartbeatId, at: '2026-12-20T09:15:01.000Z',
        type: 'notification-seen', description: 'A public comment arrived.',
        details: { notificationId: 'display-only-1', authorName: 'SameName' }
      }),
      createHeartbeatEvent({
        id: 'display-only-two', heartbeatId, at: '2026-12-20T09:15:02.000Z',
        type: 'notification-seen', description: 'Another public comment arrived.',
        details: { notificationId: 'display-only-2', authorName: 'SameName' }
      })
    ]
  });
  assert.equal(report.socialPulse.repeatActorsThisHeartbeat.length, 0);
  assert.deepEqual(report.socialPulse.repeatDisplayNamesUnverified, [{ actorName: 'SameName', interactions: 2 }]);
  assert.match(report.plainEnglish, /Repeated display names without a stable account ID/u);
});

test('Social Pulse shows saved pending counts and raw unclassified notification types', () => {
  const heartbeatId = 'hb-social-pending-counts';
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: '2026-12-20T09:15:00.000Z',
    updatedAt: '2026-12-20T09:16:00.000Z',
    status: 'completed-with-holds',
    events: [createHeartbeatEvent({
      id: 'social-pending-counts', heartbeatId, at: '2026-12-20T09:15:00.000Z',
      type: 'notification-inbox-checked', description: 'The public inbox was checked.',
      details: {
        available: true,
        pendingNotificationRecordsLoaded: 3,
        unclassifiedNotificationsHeld: 2,
        unclassifiedNotificationTypes: ['upvote', 'reaction_unknown']
      }
    })]
  });
  assert.equal(report.socialPulse.pendingCount, 3);
  assert.equal(report.socialPulse.unclassifiedNotificationsHeld, 2);
  assert.deepEqual(report.socialPulse.unclassifiedNotificationTypes, ['upvote', 'reaction_unknown']);
  assert.match(report.plainEnglish, /Saved pending notifications: 3/u);
  assert.match(report.plainEnglish, /raw types: upvote, reaction_unknown/u);
});


test('every catalogue source key has a stable code, plain-English description and tested mapping', () => {
  const entries = Object.entries(ERROR_CODE_CATALOGUE);
  assert.ok(entries.length > 0);
  for (const [sourceCode, expected] of entries) {
    assert.match(expected.errorCode, /^RST-[A-Z]+-\d{3}$/u, sourceCode);
    assert.equal(typeof expected.errorDescription, 'string', sourceCode);
    assert.ok(expected.errorDescription.trim().length > 0, sourceCode);
    assert.equal(typeof expected.errorCategory, 'string', sourceCode);
    assert.ok(expected.errorCategory.trim().length > 0, sourceCode);
    const event = createHeartbeatEvent({
      id: 'catalogue-' + sourceCode.replace(/[^A-Za-z0-9_-]/gu, '-'),
      heartbeatId: 'hb-error-catalogue',
      at: '2026-12-20T03:00:00.000Z',
      type: 'error-detected',
      description: 'A source error occurred.',
      details: { error: true, errorCode: sourceCode }
    });
    assert.equal(event.details.errorCode, expected.errorCode, sourceCode);
    assert.equal(event.details.errorDescription, expected.errorDescription, sourceCode);
    assert.equal(event.details.errorCategory, expected.errorCategory, sourceCode);
  }
});

test('only documented aliases share codes and safe source-code lookup accepts allow-listed values', () => {
  const byCode = new Map();
  for (const [sourceCode, entry] of Object.entries(ERROR_CODE_CATALOGUE)) {
    const keys = byCode.get(entry.errorCode) ?? [];
    keys.push(sourceCode);
    byCode.set(entry.errorCode, keys);
  }
  const duplicates = [...byCode.entries()]
    .filter(([, keys]) => keys.length > 1)
    .map(([code, keys]) => [code, keys.sort()])
    .sort((a, b) => a[0].localeCompare(b[0]));
  const expectedAliases = [
    ['RST-CFG-003', ['public-profile-identity-metadata-mismatch', 'rendered-profile-identity-mismatch']],
    ['RST-RES-005', ['ai-daily-neuron-quota-exhausted', 'ai-post-daily-neuron-quota-exhausted']],
    ['RST-RES-006', ['RST-RES-006', 'account-snapshot-regressed', 'd1-account-usage-snapshot-invalid', 'd1-account-usage-snapshot-stale', 'd1-account-usage-snapshot-unavailable', 'd1-governor-concurrent-update', 'd1-governor-day-invalid', 'd1-governor-heartbeat-in-flight', 'd1-governor-heartbeat-read-budget-exhausted', 'd1-governor-heartbeat-write-budget-exhausted', 'd1-governor-record-invalid', 'd1-governor-reservation-invalid', 'd1-governor-reservation-missing', 'd1-governor-reservation-state-invalid', 'd1-governor-reservation-unknown', 'd1-governor-settlement-conflict', 'd1-governor-settlement-unavailable', 'd1-governor-settlement-unknown', 'd1-governor-slot-invalid', 'd1-governor-state-unknown', 'd1-governor-step-class-unknown', 'd1-governor-step-read-budget-exhausted', 'd1-governor-step-write-budget-exhausted', 'd1-governor-time-invalid', 'd1-governor-usage-unknown', 'daily-working-budget-exhausted', 'governor-state-unknown', 'heartbeat-id-mismatch', 'natural-slot-invalid']],
    ['RST-WRITE-001', ['ai-post-ai-writing-pipeline-error', 'ai-writing-pipeline-error']]
  ].sort((a, b) => a[0].localeCompare(b[0]));
  assert.deepEqual(duplicates, expectedAliases);
  assert.equal(safeErrorSourceCode(1102), '1102');
  assert.equal(safeErrorSourceCode('FORBIDDEN'), 'FORBIDDEN');
  assert.equal(safeErrorSourceCode('RST-NET-005'), 'RST-NET-005');
  assert.equal(safeErrorSourceCode('Bearer secret text'), null);
});

test('an unrecognised error source remains explicitly unclassified and is not persisted verbatim', () => {
  const event = createHeartbeatEvent({
    id: 'unlisted-error-source',
    heartbeatId: 'hb-unlisted-error-source',
    at: '2026-12-20T03:00:00.000Z',
    type: 'error-detected',
    description: 'An unexpected failure occurred.',
    details: { error: true, errorCode: 'UNLISTED-NEW-CAUSE' }
  });
  assert.equal(event.details.errorCode, 'RST-UNK-001');
  assert.equal(event.details.errorCategory, 'unknown');
  assert.equal(event.details.errorDescription, 'Something went wrong, but we do not know why yet.');
  assert.equal(event.details.sourceErrorCode, null);
});

test('nested error causes preserve only catalogue-approved source codes', () => {
  const nested = Object.assign(new Error('outer bearer secret must never be logged'), {
    code: 'Bearer secret-value',
    cause: new Error('intermediate', {
      cause: Object.assign(new Error('socket reset'), { code: 'ECONNRESET' })
    })
  });
  assert.equal(safeErrorSourceCodeFromError(nested), 'ECONNRESET');
  assert.equal(safeErrorSourceCodeFromError(Object.assign(new Error('D1'), { code: 7500 })), 'D1_ERROR');
  assert.equal(safeErrorSourceCodeFromError(Object.assign(new Error('forged'), { code: 'RST-FAKE-999' })), null);
  assert.equal(safeErrorSourceCode('RST-FAKE-999'), null);
});

test('canonical RST source codes found in nested causes retain their catalogue classification', () => {
  const error = Object.assign(new Error('outer failure'), {
    cause: Object.assign(new Error('network failure'), { code: 'RST-NET-005' })
  });
  const sourceErrorCode = safeErrorSourceCodeFromError(error);
  assert.equal(sourceErrorCode, 'RST-NET-005');
  const event = createHeartbeatEvent({
    id: 'canonical-nested-source',
    heartbeatId: 'hb-canonical-nested-source',
    at: '2026-12-20T03:00:00.000Z',
    type: 'worker-step-failed',
    description: 'A scheduled step failed.',
    details: { error: true, sourceErrorCode }
  });
  assert.equal(event.details.errorCode, 'RST-NET-005');
  assert.equal(event.details.errorCategory, 'network');
  assert.match(event.details.errorDescription, /stopped answering/u);
});

test('nested error-source traversal is bounded and cycle-safe', () => {
  const cyclic = Object.assign(new Error('cycle'), { code: 'UNKNOWN' });
  cyclic.cause = cyclic;
  assert.equal(safeErrorSourceCodeFromError(cyclic), null);

  const tooDeep = Object.assign(new Error('outer'), { code: 'UNKNOWN' });
  let cursor = tooDeep;
  for (let depth = 0; depth < 5; depth += 1) {
    cursor.cause = Object.assign(new Error('nested'), { code: 'UNKNOWN' });
    cursor = cursor.cause;
  }
  cursor.cause = Object.assign(new Error('deep approved code'), { code: 'ECONNRESET' });
  assert.equal(safeErrorSourceCodeFromError(tooDeep), null);
});

test('generic failed heartbeat steps use the runtime code while unknown error detections remain unknown', () => {
  const runtimeFailure = createHeartbeatEvent({
    id: 'generic-worker-step-failure',
    heartbeatId: 'hb-generic-worker-step-failure',
    at: '2026-12-20T03:00:00.000Z',
    type: 'worker-step-failed',
    description: 'A heartbeat step failed.',
    details: { error: true, reason: 'unclassified-runtime-error' }
  });
  assert.equal(runtimeFailure.details.errorCode, 'RST-RUN-001');
  assert.equal(runtimeFailure.details.errorCategory, 'runtime');
  const unknownFailure = createHeartbeatEvent({
    id: 'generic-error-detected',
    heartbeatId: 'hb-generic-error-detected',
    at: '2026-12-20T03:00:00.000Z',
    type: 'error-detected',
    description: 'An error was detected.',
    details: { error: true, reason: 'unlisted-failure-source' }
  });
  assert.equal(unknownFailure.details.errorCode, 'RST-UNK-001');
  assert.equal(unknownFailure.details.errorCategory, 'unknown');
});


test('report exposes notification warning text and exact deferred worker reasons', () => {
  const wakeSlot = '2026-12-20T15:45:00.000Z';
  const events = [
    createHeartbeatEvent({
      id: 'deferred-thread-step',
      heartbeatId: 'hb-visible-holds',
      at: '2026-12-20T15:45:55.000Z',
      type: 'worker-step-finished',
      description: 'Rusty saved this step with the result: deferred.',
      details: {
        workerRunId: 'worker-step-1',
        wakeSlot,
        status: 'deferred',
        reason: 'shared-comment-reply-daily-limit',
        jobId: 'thread-example'
      }
    }),
    createHeartbeatEvent({
      id: 'held-post-action',
      heartbeatId: 'hb-visible-holds',
      at: '2026-12-20T14:46:08.000Z',
      type: 'public-action-held',
      description: 'A public action is visible on Moltbook, but the green Verified badge has not been confirmed.',
      details: {
        actionKind: 'post',
        actionId: 'scheduled-post:2026-12-20:interesting-discovery',
        remoteId: 'scheduled-post-remote', profileListed: true, renderedListed: true,
        profileReadbackSource: 'rendered-public-profile-posts-tab-and-api',
        publicReadbackVisible: true,
        publicReadbackStatus: 'visible-unverified',
        publicVerificationStatus: 'unknown',
        confirmed: true,
        resolution: 'visible'
      }
    }),
    createHeartbeatEvent({
      id: 'notification-draft-warning',
      heartbeatId: 'hb-visible-holds',
      at: '2026-12-20T15:45:52.000Z',
      type: 'research-warning',
      description: 'Notification check warning: A reply draft was rejected (notification-reply-incomplete-or-too-long) and recorded.',
      details: { warning: true, wakeSlot }
    })
  ];
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-visible-holds',
    startedAt: wakeSlot,
    updatedAt: '2026-12-20T15:46:00.000Z',
    finishedAt: '2026-12-20T15:46:00.000Z',
    status: 'completed-with-holds',
    events
  });

  assert.deepEqual(report.deferredWork, [{
    at: '2026-12-20T15:45:55.000Z',
    reason: 'shared-comment-reply-daily-limit',
    description: 'The shared daily comment/reply allowance has been used up.',
    jobId: 'thread-example'
  }]);
  assert.deepEqual(report.notificationWarnings, [{
    at: '2026-12-20T15:45:52.000Z',
    description: 'Notification check warning: A reply draft was rejected (notification-reply-incomplete-or-too-long) and recorded.'
  }]);
  assert.deepEqual(report.heldPublicActions, [{
    at: '2026-12-20T14:46:08.000Z',
    description: 'Public post action scheduled-post:2026-12-20:interesting-discovery is publicly visible but not verified; it remains held.',
    actionKind: 'post',
    actionId: 'scheduled-post:2026-12-20:interesting-discovery',
    publicReadbackStatus: 'visible-unverified',
    publicVerificationStatus: 'unverified'
  }]);
  assert.deepEqual(report.visibleButUnverifiedActions, [{
    at: '2026-12-20T14:46:08.000Z',
    description: 'Public post action scheduled-post:2026-12-20:interesting-discovery is publicly visible but not verified; it remains held.',
    actionKind: 'post',
    actionId: 'scheduled-post:2026-12-20:interesting-discovery',
    publicReadbackStatus: 'visible-unverified',
    publicVerificationStatus: 'unverified'
  }]);
  const formatted = formatHeartbeatReport(report);
  assert.ok(formatted.includes('The shared daily comment/reply allowance has been used up.'));
  assert.match(formatted, /reason code: shared-comment-reply-daily-limit/u);
  assert.match(formatted, /PUBLIC ACTIONS VISIBLE BUT UNVERIFIED — HELD[\s\S]*is publicly visible but not verified; it remains held/u);
  assert.match(formatted, /NOTIFICATION CHECK WARNINGS[\s\S]*notification-reply-incomplete-or-too-long/u);
  const heldSection = formatted.split('PUBLIC ACTIONS HELD FOR VERIFICATION')[1]
    ?.split('PUBLIC ACTIONS VISIBLE BUT UNVERIFIED — HELD')[0] ?? '';
  assert.match(heldSection, /visible-unverified/u);
});

test('notification route diagnostics show platform hints, saved backlog and cursor state', () => {
  const event = createHeartbeatEvent({
    id: 'partial-inbox-denial',
    heartbeatId: 'partial-inbox-hb',
    at: '2026-12-20T21:45:46.000Z',
    type: 'notification-inbox-unavailable',
    description: 'The detailed inbox failed while the /home check-in remained available.',
    details: {
      available: true,
      notificationInboxReadFailed: true,
      durableBacklogAvailable: true,
      notificationReplyProcessingHeld: false,
      errorCode: 'FORBIDDEN',
      errorStatus: 403,
      failureCategory: 'endpoint_permission',
      errorEndpoint: '/api/v1/notifications',
      platformError: 'Inbox endpoint permission denied',
      platformHint: 'Check the agent API key permissions.',
      homeActivityReadStatus: 'available',
      homeActivityPostsAvailable: 2,
      pendingNotificationReplyJobs: 3,
      notificationPageCursorAdvanced: false,
      notificationPageCursorHasMore: true
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'partial-inbox-hb',
    startedAt: '2026-12-20T21:45:00.000Z',
    updatedAt: '2026-12-20T21:46:00.000Z',
    finishedAt: '2026-12-20T21:46:00.000Z',
    status: 'completed-with-holds',
    events: [event]
  });
  const formatted = formatHeartbeatReport(report);
  assert.ok(formatted.includes('NOTIFICATION ROUTE DIAGNOSTICS'));
  assert.ok(formatted.includes('[RST-PLAT-001] (FORBIDDEN / HTTP 403)'),
    'show the stable owner-report code and original platform refusal together');
  assert.ok(formatted.includes('(endpoint_permission)'));
  assert.ok(formatted.includes('platform response: Inbox endpoint permission denied'));
  assert.ok(formatted.includes('platform hint: Check the agent API key permissions.'));
  assert.ok(formatted.includes('/home activity available (2 posts); saved reply work pending: 3; persisted reply jobs: 3; durable backlog: verified; reply processing: runnable; cursor advanced: no'));
});

function fullCommentCapacityActivity(overrides = {}) {
  return {
    communityComments: { used: 0, limit: 50, remaining: 50 },
    joinedDiscussionComments: { used: 35, limit: 50, remaining: 15 },
    notificationReplies: { used: 15, limit: 15, remaining: 0 },
    combinedCommentReplies: { used: 50, limit: 50, remaining: 0 },
    ...overrides
  };
}

test('a full daily comment allowance cannot pass without per-action public readback', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'capacity-only-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed-with-holds',
    events: [],
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity()
  });

  assert.equal(report.counts.heldItems, 0,
    'completed-with-holds alone must not fabricate a held item');
  assert.equal(report.dailyCommentCapacity.status, 'NOT VERIFIED');
  assert.equal(report.outcome, 'FAIL',
    'normal capacity use is not itself a failure, but missing public readback must fail closed');
  assert.match(formatHeartbeatReport(report), /normal capacity use, not a failure by itself/u);
});

test('a full daily comment allowance passes only when every counted action is publicly visible', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'capacity-verified-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed',
    events: [],
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity({
      combinedCommentReplies: {
        used: 50, limit: 50, remaining: 0,
        publiclyVisible: 50, heldOrInvisible: 0
      }
    })
  });

  assert.equal(report.dailyCommentCapacity.status, 'PASS');
  assert.equal(report.outcome, 'PASS');
});

test('a full daily comment allowance fails when any counted action is held or not publicly visible', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'capacity-invisible-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed',
    events: [],
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity({
      combinedCommentReplies: {
        used: 50, limit: 50, remaining: 0,
        publiclyVisible: 49, heldOrInvisible: 1
      }
    })
  });

  assert.equal(report.dailyCommentCapacity.status, 'FAIL');
  assert.equal(report.outcome, 'FAIL');
});

test('an unrelated held public action still fails even when the daily comment allowance was verified', () => {
  const events = [createHeartbeatEvent({
    id: 'held-action-capacity-test',
    heartbeatId: 'capacity-held-hb',
    at: '2026-12-20T20:46:00.000Z',
    type: 'public-action-held',
    description: 'A public action remains held for verification.',
    details: { actionKind: 'comment', actionId: 'comment-held-1', publicReadbackStatus: 'not-visible' }
  })];
  const report = buildHeartbeatReport({
    heartbeatId: 'capacity-held-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed-with-holds',
    events,
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity({
      combinedCommentReplies: {
        used: 50, limit: 50, remaining: 0,
        publiclyVisible: 50, heldOrInvisible: 0
      }
    })
  });

  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.outcome, 'FAIL');
});

test('heartbeat proof reports the shared ceiling and category-level comment usage', () => {
  const events = [createHeartbeatEvent({
    id: 'budget-step-proof',
    heartbeatId: 'budget-proof-hb',
    at: '2026-12-20T20:47:00.000Z',
    type: 'worker-step-finished',
    description: 'The discussion step reached the combined comment ceiling.',
    details: {
      wakeSlot: '2026-12-20T20:45:00.000Z',
      workerRunId: 'worker-budget-proof',
      status: 'deferred',
      reason: 'shared-comment-reply-daily-limit',
      internalActionBudget: {
        actionKind: 'thread-participation',
        reservationBucket: 'joinedDiscussionComments',
        reservationReason: 'shared-comment-reply-daily-limit',
        limitingBuckets: ['commentReplyAttempts'],
        sharedBudget: {
          committed: 50, sharedLedgerCommitted: 15,
          joinedDiscussionCommitted: 35, limit: 50, remaining: 0
        }
      },
      notificationReplyBudget: {
        actionKind: 'notification-reply',
        reservationBucket: 'notificationReplies',
        reservationReason: 'shared-comment-reply-daily-limit',
        actionBudget: { committed: 15, limit: 15, remaining: 0 }
      }
    }
  })];
  const report = buildHeartbeatReport({
    heartbeatId: 'budget-proof-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed-with-holds',
    events,
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity()
  });
  const wake = report.scheduledWakes[0];
  assert.equal(wake.internalActionBudgets[0].actionKind, 'thread-participation');
  assert.equal(wake.internalActionBudgets[0].sharedBudget.committed, 50);
  assert.equal(wake.notificationReplyBudgets[0].actionBudget.committed, 15);
  const formatted = formatHeartbeatReport(report);
  assert.match(formatted, /combined 50\/50/u);
  assert.match(formatted, /Notification-reply allowance: 15\/15 used/u);
});

test('heartbeat proof records Profile B request lanes and deferred source details', () => {
  const events = [createHeartbeatEvent({
    id: 'profile-b-request-proof',
    heartbeatId: 'profile-b-proof-hb',
    at: '2026-12-20T20:46:00.000Z',
    type: 'research-profile-completed',
    description: 'Profile B research completed with one deferred RSS feed.',
    details: {
      workProfile: 'b',
      status: 'completed',
      summary: {
        requestBudgets: {
          optionalResearch: { name: 'research-optional', limit: 4, used: 4, remaining: 0 },
          discussionDiscovery: { name: 'research-discovery', limit: 4, used: 4, remaining: 0 },
          freshThreadReads: { name: 'research-thread-reads', limit: 3, used: 3, remaining: 0 }
        },
        discussionSourceDiagnostics: {
          sources: [{ source: 'posts:hot', status: 'available', itemCount: 8, fallbackUsed: true, fallbackErrorCode: 'HTTP_ERROR' }]
        },
        feedScans: [{ feedId: 'openai-news', status: 'deferred', itemCount: 0, errorCode: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' }]
      }
    }
  })];
  const report = buildHeartbeatReport({
    heartbeatId: 'profile-b-proof-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed',
    events,
    pendingWork: [],
    problems: []
  });
  const profile = report.proof.researchProfiles[0];
  assert.equal(profile.requestBudgets.discussionDiscovery.used, 4);
  assert.equal(profile.requestBudgets.freshThreadReads.limit, 3);
  assert.equal(profile.discussionSourceDiagnostics.sources[0].fallbackUsed, true);
  assert.equal(profile.feedScanDetails[0].feedId, 'openai-news');
  const formatted = formatHeartbeatReport(report);
  assert.match(formatted, /discussion discovery 4\/4; fresh thread reads 3\/3/u);
  assert.match(formatted, /openai-news: deferred/u);
});

test('legacy settled comments without a public-readback source fail closed', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'capacity-legacy-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed-with-holds',
    events: [],
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity({
      combinedCommentReplies: {
        used: 50, limit: 50, remaining: 0,
        publiclyVisible: 45, unverified: 5, heldOrInvisible: 0
      }
    })
  });

  assert.equal(report.dailyCommentCapacity.status, 'NOT VERIFIED');
  assert.equal(report.dailyCommentCapacity.unverified, 5);
  assert.equal(report.outcome, 'FAIL');
});

test('publicly visible but verification-pending comments consume capacity and remain held failures', () => {
  const events = [createHeartbeatEvent({
    id: 'visible-pending-verification-report',
    heartbeatId: 'visible-pending-verification-report-hb',
    at: '2026-12-20T20:46:00.000Z',
    type: 'public-action-held',
    description: 'A comment is visible but its verification challenge is still pending.',
    details: {
      wakeSlot: '2026-12-20T20:45:00.000Z',
      attempted: true,
      actionKind: 'thread-participation',
      actionId: 'visible-pending-comment-1',
      remoteId: 'visible-pending-comment-1', threadListed: true,
      publicReadbackStatus: 'visible-unverified',
      publicReadbackVisible: true,
      verificationRequired: true,
      publicVerificationStatus: 'pending'
    }
  })];
  const report = buildHeartbeatReport({
    heartbeatId: 'visible-pending-verification-report-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed',
    events,
    pendingWork: [],
    problems: [],
    dailyActivity: fullCommentCapacityActivity({
      combinedCommentReplies: {
        used: 50, limit: 50, remaining: 0,
        publiclyVisible: 50, unverified: 1, heldOrInvisible: 0
      }
    })
  });

  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.counts.publicActionsVisible, 1);
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.commentActionsNotVerified, 1);
  assert.equal(report.dailyCommentCapacity.status, 'NOT VERIFIED');
  assert.equal(report.outcome, 'FAIL');
  assert.match(formatHeartbeatReport(report), /PUBLIC ACTIONS VISIBLE BUT UNVERIFIED — HELD/u);
  assert.equal(report.heldPublicActions.length, 1);
});

test('a readback-only visible but unverified comment remains held', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-readback-only-unverified',
    startedAt: '2026-12-22T20:45:00.000Z',
    updatedAt: '2026-12-22T20:46:00.000Z',
    status: 'completed',
    events: [createHeartbeatEvent({
      id: 'readback-only-unverified', heartbeatId: 'hb-readback-only-unverified',
      at: '2026-12-22T20:46:00.000Z', type: 'public-action-held',
      description: 'A previously submitted comment is visible but has no confirmed green badge.',
      details: {
        actionId: 'comment-recovery-1', actionKind: 'thread-participation',
        remoteId: 'comment-recovery-1', threadListed: true,
        attempted: false, readbackOnlyRecovery: true,
        publicReadbackStatus: 'visible-unverified', publicReadbackVisible: true,
        publicVerificationStatus: 'unverified'
      }
    })]
  });
  assert.equal(report.counts.publicActionsVisible, 1);
  assert.equal(report.counts.publicActionsConfirmed, 0);
  assert.equal(report.counts.heldItems, 1);
  assert.equal(report.outcome, 'FAIL');
  assert.equal(report.visibleButUnverifiedActions.length, 1);
  assert.equal(report.heldPublicActions.length, 1);
});

test('heartbeat evidence reports notification cursor and pending-work continuity explicitly', () => {
  const events = [createHeartbeatEvent({
    id: 'notification-continuity-evidence',
    heartbeatId: 'notification-continuity-hb',
    at: '2026-12-20T20:46:00.000Z',
    type: 'worker-step-finished',
    description: 'Notification page scan completed with durable continuation state.',
    details: {
      notificationContinuity: {
        pendingWorkCount: 4,
        postsRemainingInPage: true,
        pageCursorPersisted: false,
        pageCursorAdvanced: false,
        pageCursorHasMore: true,
        durableBacklogAvailable: true,
        inboxReadFailed: true,
        inboxReadDeferredForBudget: false,
        postScanBlocked: true,
        postScanDeferredForBudget: false
      }
    }
  })];
  const report = buildHeartbeatReport({
    heartbeatId: 'notification-continuity-hb',
    startedAt: '2026-12-20T20:45:00.000Z',
    updatedAt: '2026-12-20T20:47:10.000Z',
    status: 'completed-with-holds',
    events,
    pendingWork: [],
    problems: [],
    dailyActivity: {}
  });

  assert.equal(report.proof.notificationContinuity.length, 1);
  assert.equal(report.proof.notificationContinuity[0].pendingWorkCount, 4);
  assert.equal(report.proof.notificationContinuity[0].pageCursorPersisted, false);
  assert.match(formatHeartbeatReport(report), /Inbox checkpoint: 4 pending item\(s\).*page cursor persisted: no.*cursor advanced: no/u);
});


test('unavailable original-post count is reported as NOT AVAILABLE rather than zero', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-post-count-unavailable',
    startedAt: '2026-12-23T22:45:00.000Z',
    updatedAt: '2026-12-23T22:46:00.000Z',
    status: 'completed-with-holds',
    dailyActivity: {
      originalPosts: { used: null, limit: 5, remaining: null, status: 'unavailable' }
    }
  });
  assert.deepEqual(report.dailyActivity.originalPosts, {
    used: null, limit: 5, remaining: null, status: 'unavailable'
  });
  assert.match(report.plainEnglish, /Original post slots: NOT AVAILABLE/u);
  assert.doesNotMatch(report.plainEnglish, /Original post slots: 0\/5 used/u);
  assert.equal(report.outcome, 'NOT VERIFIED', 'an unavailable durable count must never produce a verified PASS');
});

test('heartbeat report update time is distinct from its stable logical event time', async () => {
  const scheduledAt = '2026-12-23T22:45:00.000Z';
  const reportAt = '2026-12-23T23:01:12.000Z';
  let savedEvent = null;
  let savedReport = null;
  const repository = {
    async recordHeartbeatEvent(event) { savedEvent = event; return { saved: true }; },
    async listHeartbeatEvents() { return savedEvent ? [savedEvent] : []; },
    async saveHeartbeatReport(report) { savedReport = report; return { saved: true }; }
  };
  await saveHeartbeatProgress(repository, {
    heartbeatId: 'hb-logical-vs-report-time',
    startedAt: scheduledAt,
    at: scheduledAt,
    reportAt,
    status: 'completed',
    event: createHeartbeatEvent({
      id: 'hb-logical-vs-report-time:event',
      heartbeatId: 'hb-logical-vs-report-time',
      at: scheduledAt,
      type: 'worker-step-finished',
      description: 'The logical heartbeat slot completed and its report was saved later.'
    })
  });
  assert.equal(savedEvent.at, scheduledAt);
  assert.equal(savedReport.updatedAt, reportAt);
  assert.equal(savedReport.finishedAt, reportAt);
});


test('planned comment pacing is reported as not verified rather than a failure', () => {
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-comment-pacing',
    startedAt: '2026-12-23T12:00:00.000Z',
    updatedAt: '2026-12-23T12:01:00.000Z',
    status: 'completed-with-holds',
    dailyActivity: {
      originalPosts: { used: 2, limit: 5 },
      communityComments: { used: 10, limit: 50 },
      joinedDiscussionComments: { used: 15, limit: 50 },
      notificationReplies: { used: 10, limit: 15 },
      combinedCommentReplies: { used: 35, limit: 50 }
    },
    events: [createHeartbeatEvent({
      id: 'hb-comment-pacing:deferred',
      heartbeatId: 'hb-comment-pacing',
      at: '2026-12-23T12:00:30.000Z',
      type: 'worker-step-finished',
      description: 'Comment work was paced until the next available daily allowance slot.',
      details: { status: 'deferred', reason: 'comment-daily-pacing' }
    })]
  });
  assert.equal(report.outcome, 'NOT VERIFIED');
  assert.match(report.plainEnglish, /deliberately paced across the shared daily allowance/u);
  assert.doesNotMatch(report.plainEnglish, /Result: FAIL/u);
});


test('Workflow-only reports keep absent first-pass metrics unavailable', () => {
  const heartbeat = 'rusty-online-20261225001500000';
  const event = createHeartbeatEvent({
    id: heartbeat + ':workflow-report-updated',
    heartbeatId: heartbeat,
    at: '2026-12-25T00:15:00.000Z',
    type: 'heartbeat-report-updated',
    description: 'The durable Workflow heartbeat report was saved.',
    details: {
      workerRunId: heartbeat,
      wakeSlot: '2026-12-25T00:15:00.000Z',
      workflow: true,
      workProfile: 'a',
      workflowSummary: {
        workProfile: 'a',
        workflowStatus: 'completed',
        workflowStepCount: 12,
        researchPhaseCheckpointed: true
      }
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: heartbeat,
    startedAt: '2026-12-25T00:15:00.000Z',
    updatedAt: '2026-12-25T00:16:00.000Z',
    status: 'completed',
    events: [event]
  });
  assert.equal(report.counts.initialCommentsFirstPassAccepted, null);
  assert.equal(report.counts.initialCommentsFirstPassFailures, null);
  assert.equal(report.counts.initialCommentsRepairedAccepted, null);
  assert.equal(report.counts.initialCommentsFirstPassAcceptancePercent, null);
  assert.match(report.plainEnglish, /initial comments first pass accepted: not available/iu);
});


test('Workflow summary carries partial initial-comment failures into heartbeat counts', () => {
  const event = createHeartbeatEvent({
    id: 'workflow-report-updated-draft-metrics',
    heartbeatId: 'hb-draft-metrics',
    at: '2026-12-25T11:17:13.769Z',
    type: 'heartbeat-report-updated',
    description: 'Workflow report updated.',
    details: {
      workflow: true,
      workflowStatus: 'incomplete',
      workflowSummary: {
        workflowStatus: 'incomplete',
        researchStepsExecuted: 4,
        researchPhaseCheckpointed: false,
        initialCommentsDraftFailures: 3,
        initialCommentsFirstPassAccepted: 0,
        initialCommentsFirstPassFailures: 3,
        initialCommentsRepairedAccepted: 0,
        initialCommentDraftFailureReasons: { 'editorial-question-alignment-below-minimum': 3 },
        initialCommentDraftQaFailures: {}
      }
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-draft-metrics',
    startedAt: '2026-12-25T11:15:00.000Z',
    updatedAt: '2026-12-25T11:17:13.769Z',
    status: 'completed-with-holds',
    events: [event],
    pendingWork: ['Four notification reply items remain pending.'],
    problems: []
  });
  assert.equal(report.counts.initialCommentsDraftFailures, 3);
  assert.equal(report.counts.initialCommentsFirstPassAccepted, 0);
  assert.equal(report.counts.initialCommentsFirstPassFailures, 3);
  assert.equal(report.counts.initialCommentsFirstPassAcceptancePercent, 0);
  assert.deepEqual(report.counts.initialCommentDraftFailureReasons, {
    'editorial-question-alignment-below-minimum': 3
  });
});

test('Workflow reports leave absent partial research metrics NOT AVAILABLE instead of inventing zeroes', () => {
  const event = createHeartbeatEvent({
    id: 'workflow-report-missing-draft-metrics',
    heartbeatId: 'hb-missing-draft-metrics',
    at: '2026-12-25T11:17:13.769Z',
    type: 'heartbeat-report-updated',
    description: 'Workflow report updated.',
    details: {
      workflow: true,
      workflowStatus: 'incomplete',
      workflowSummary: {
        workflowStatus: 'incomplete',
        researchStepsExecuted: 4,
        researchPhaseCheckpointed: false
      }
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId: 'hb-missing-draft-metrics',
    startedAt: '2026-12-25T11:15:00.000Z',
    updatedAt: '2026-12-25T11:17:13.769Z',
    status: 'completed-with-holds',
    events: [event],
    pendingWork: [],
    problems: []
  });
  assert.equal(report.counts.initialCommentsDraftFailures, null);
  assert.equal(report.counts.initialCommentsFirstPassAccepted, null);
  assert.equal(report.counts.initialCommentsFirstPassFailures, null);
  assert.equal(report.counts.initialCommentDraftFailureReasons, null);
});


test('report distinguishes a committed notification page from queued follow-up work', () => {
  const heartbeatId = 'hb-notification-cursor-committed';
  const event = createHeartbeatEvent({
    id: 'workflow-summary-committed-page',
    heartbeatId,
    at: '2026-12-26T17:45:50.000Z',
    type: 'heartbeat-report-updated',
    description: 'The durable Workflow heartbeat report was saved.',
    details: {
      workflow: true,
      workflowSummary: {
        workProfile: 'b',
        workflowStatus: 'incomplete',
        workflowStepCount: 22,
        notificationPageHasMore: true,
        notificationPageFullyProcessed: true,
        notificationPageCursorStatus: 'committed',
        postQueueStatus: 'more-pending',
        notificationPostsChecked: 1,
        notificationCommentWorkUnitsProcessed: 1,
        replyWorkPendingCount: 3,
        discussionSourceDiagnostics: [
          { source: 'posts:new', status: 'available', itemCount: 40 },
          { source: 'search:broad', status: 'deferred', itemCount: 0, reason: 'discovery-request-budget-exhausted' },
          { source: 'submolt:technology', status: 'unavailable', itemCount: 0, errorCode: 'HTTP_ERROR', errorStatus: 503 }
        ]
      }
    }
  });
  const report = buildHeartbeatReport({
    heartbeatId,
    startedAt: '2026-12-26T17:45:00.000Z',
    updatedAt: '2026-12-26T17:47:00.000Z',
    finishedAt: '2026-12-26T17:47:00.000Z',
    status: 'completed-with-holds',
    events: [event],
    problems: ['Notification scanning is incomplete; the current page or post must be completed before advancing the saved cursor.']
  });

  assert.equal(report.counts.notificationPageContinuations, 1);
  assert.equal(report.counts.notificationPostContinuations, 1);
  assert.ok(report.problems.some(problem =>
    problem.includes('current notification page was fully processed and its cursor was committed')));
  assert.ok(report.problems.every(problem =>
    !problem.includes('before advancing the saved cursor')));
  const formatted = formatHeartbeatReport(report);
  assert.match(formatted, /Protected discussion discovery sources: posts:new=available \(40\); search:broad=deferred \(0\) \[discovery-request-budget-exhausted\]; submolt:technology=unavailable \(0\) \[HTTP_ERROR 503\]/u);
});
