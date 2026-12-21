import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateObservabilitySocialPulse, normalizeObservabilitySocialPulseRows } from '../scripts/rusty-observability-social-pulse.mjs';

const heartbeat = (id, observedAt, recentInteractions, recentInteractionsOmitted = 0) => ({
  heartbeatId: id, observedAt, recentInteractions, recentInteractionsOmitted
});
const interaction = (overrides = {}) => ({
  eventId: 'event-1', notificationId: 'notification-1', type: 'comment',
  actorId: 'account-1', actorName: 'Alice', receivedAt: '2026-12-20T04:00:00.000Z',
  postId: 'post-1', commentId: 'comment-1', parentCommentId: 'parent-1',
  replyStatus: 'No confirmed reply recorded in this heartbeat.',
  contentPreview: 'Hello there', ...overrides
});

test('deduplicates repeated notification IDs across heartbeats and keeps first/last observation', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [interaction()]),
    heartbeat('hb-2', '2026-12-20T04:15:00.000Z', [interaction({
      eventId: 'event-2', replyStatus: 'Reply confirmed visible on Moltbook.'
    })])
  ], { from: '2026-12-20T04:00:00.000Z', to: '2026-12-20T05:00:00.000Z' });
  assert.equal(result.uniqueInteractionCount, 1);
  assert.equal(result.duplicateObservationsSuppressed, 1);
  assert.equal(result.interactions[0].firstObservedAt, '2026-12-20T04:05:00.000Z');
  assert.equal(result.interactions[0].lastObservedAt, '2026-12-20T04:15:00.000Z');
  assert.deepEqual(result.interactions[0].heartbeatIds, ['hb-1', 'hb-2']);
  assert.equal(result.interactions[0].replyStatus, 'Reply confirmed visible on Moltbook.');
  assert.equal(result.actors[0].interactions, 1);
});

test('uses eventId only as a fallback and never invents a deduplication key', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [
      interaction({ notificationId: null, eventId: 'fallback-event' }),
      interaction({ notificationId: null, eventId: null })
    ])
  ]);
  assert.equal(result.uniqueInteractionCount, 1);
  assert.equal(result.nonDeduplicableRecords, 1);
  assert.equal(result.coverageStatus, 'partial');
  assert.equal(result.interactions[0].key, 'event:fallback-event');
  assert.deepEqual(result.interactions[0].heartbeatIds, ['hb-1']);
});

test('groups repeats only by stable actor ID and leaves display-name-only identities separate', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [
      interaction({ notificationId: 'n-1', eventId: 'e-1' }),
      interaction({ notificationId: 'n-2', eventId: 'e-2', receivedAt: '2026-12-20T04:10:00.000Z' }),
      interaction({ notificationId: 'n-3', eventId: 'e-3', actorId: null, actorName: 'Alice' }),
      interaction({ notificationId: 'n-4', eventId: 'e-4', actorId: null, actorName: 'Alice' })
    ])
  ]);
  assert.equal(result.actors.length, 1);
  assert.equal(result.actors[0].actorId, 'account-1');
  assert.equal(result.actors[0].interactions, 2);
  assert.equal(result.repeatActors.length, 1);
  assert.equal(result.identityUnverifiedInteractions.length, 2);
  assert.equal(result.identityRule.includes('never used to merge'), true);
});

test('marks conflicting actor IDs for one notification as unverified instead of merging accounts', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [interaction({ actorId: 'account-1' })]),
    heartbeat('hb-2', '2026-12-20T04:06:00.000Z', [interaction({ actorId: 'account-2' })])
  ]);
  assert.equal(result.uniqueInteractionCount, 1);
  assert.equal(result.actors.length, 0);
  assert.equal(result.identityUnverifiedInteractions[0].identityStatus, 'conflicting_actor_ids');
  assert.equal(result.coverageStatus, 'partial');
});

test('reports bounded-query omissions and truncation instead of claiming complete history', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [interaction()], 3)
  ], { queryTruncated: true, historyLimitReached: true });
  assert.equal(result.coverageStatus, 'partial');
  assert.equal(result.omittedInteractions, 3);
  assert.equal(result.queryTruncated, true);
  assert.equal(result.historyLimitReached, true);
  assert.match(result.limitation, /bounded Observability query window/);
});

test('uses only supplied observation timestamps and preserves unavailable times as null', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', 'not-a-time', [interaction({ receivedAt: 'also-not-a-time' })])
  ]);
  assert.equal(result.interactions[0].firstObservedAt, null);
  assert.equal(result.interactions[0].receivedAt, null);
  assert.equal(result.interactions[0].firstContactAt, null);
  assert.equal(result.interactions[0].lastContactAt, null);
  assert.equal(result.queryWindow.from, null);
  assert.equal(result.queryWindow.to, null);
});

test('calculates first and last contact from receivedAt, separately from observation time', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-later', '2026-12-20T05:10:00.000Z', [
      interaction({ notificationId: 'n-later', eventId: 'e-later', receivedAt: '2026-12-20T05:00:00.000Z' })
    ]),
    heartbeat('hb-earlier', '2026-12-20T05:20:00.000Z', [
      interaction({ notificationId: 'n-earlier', eventId: 'e-earlier', receivedAt: '2026-12-20T04:30:00.000Z' })
    ])
  ]);
  const actor = result.actors[0];
  assert.equal(actor.firstContactAt, '2026-12-20T04:30:00.000Z');
  assert.equal(actor.lastContactAt, '2026-12-20T05:00:00.000Z');
  assert.equal(actor.firstObservedAt, '2026-12-20T05:10:00.000Z');
  assert.equal(actor.lastObservedAt, '2026-12-20T05:20:00.000Z');
  assert.equal(result.repeatActors[0].interactions, 2);
});

test('does not call an interaction unanswered merely because no reply was confirmed in that heartbeat', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [interaction()])
  ]);
  assert.equal(result.unansweredConversations.length, 0);
  assert.equal(result.actors[0].unansweredConversationCount, 0);
});

test('lists explicitly unanswered public threads and groups repeated contacts by actor and thread', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [
      interaction({ notificationId: 'n-1', eventId: 'e-1', replyStatus: 'unanswered' }),
      interaction({ notificationId: 'n-2', eventId: 'e-2', replyStatus: 'awaiting reply', receivedAt: '2026-12-20T04:10:00.000Z' })
    ])
  ]);
  assert.equal(result.unansweredConversations.length, 1);
  assert.equal(result.unansweredConversations[0].actorId, 'account-1');
  assert.equal(result.unansweredConversations[0].threadId, 'parent-1');
  assert.equal(result.unansweredConversations[0].interactionCount, 2);
  assert.equal(result.actors[0].unansweredConversationCount, 1);
  assert.equal(result.actors[0].unansweredConversations[0].lastContactAt, '2026-12-20T04:10:00.000Z');
});

test('a later publicly confirmed reply removes the interaction from unanswered conversations', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [interaction({ replyStatus: 'unanswered' })]),
    heartbeat('hb-2', '2026-12-20T04:15:00.000Z', [interaction({ replyStatus: 'Reply confirmed visible on Moltbook.' })])
  ]);
  assert.equal(result.unansweredConversations.length, 0);
  assert.equal(result.interactions[0].unanswered, false);
});

test('does not merge unanswered conversations for display-name-only actors', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [
      interaction({ notificationId: 'n-1', eventId: 'e-1', actorId: null, actorName: 'Alice', replyStatus: 'unanswered' }),
      interaction({ notificationId: 'n-2', eventId: 'e-2', actorId: null, actorName: 'Alice', replyStatus: 'unanswered' })
    ])
  ]);
  assert.equal(result.unansweredConversations.length, 2);
  assert.equal(result.unansweredConversations[0].identityStatus, 'identity_unverified');
  assert.equal(result.actors.length, 0);
});


test('redacts credential-like text from stored content previews before reporting', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [interaction({
      contentPreview: 'Bearer supersecret api_key=topsecret password:foo secret=bar moltbook_12345678901234567890'
    })])
  ], { from: '2026-12-20T04:00:00.000Z', to: '2026-12-20T05:00:00.000Z' });
  assert.equal(
    result.interactions[0].contentPreview,
    'Bearer [redacted] api_key=[redacted] password=[redacted] secret=[redacted] [redacted-token]'
  );
});

test('actor summaries expose interaction types, thread references and latest reply status', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [
      interaction({ notificationId: 'n-comment', eventId: 'e-comment', type: 'comment' }),
      interaction({
        notificationId: 'n-follow', eventId: 'e-follow', type: 'new follower',
        receivedAt: '2026-12-20T04:10:00.000Z', postId: null, commentId: null,
        parentCommentId: null, replyStatus: 'No reply was needed.'
      })
    ])
  ], { from: '2026-12-20T04:00:00.000Z', to: '2026-12-20T05:00:00.000Z' });
  assert.deepEqual(result.actors[0].interactionTypes, ['comment', 'new follower']);
  assert.equal(result.actors[0].threadReferences.length, 2);
  assert.equal(result.actors[0].lastReplyStatus, 'No reply was needed.');
  assert.equal(result.actors[0].lastInteractionAt, '2026-12-20T04:10:00.000Z');
});

test('caps displayed actors and marks the relationship report partial when actors are omitted', () => {
  const result = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T04:05:00.000Z', [
      interaction({ notificationId: 'n-1', eventId: 'e-1', actorId: 'account-1' }),
      interaction({ notificationId: 'n-2', eventId: 'e-2', actorId: 'account-2', actorName: 'Bob' })
    ])
  ], { from: '2026-12-20T04:00:00.000Z', to: '2026-12-20T05:00:00.000Z', maxActors: 1 });
  assert.equal(result.actors.length, 1);
  assert.equal(result.omittedActors, 1);
  assert.equal(result.coverageStatus, 'partial');
});

test('rejects Observability history windows wider than seven days', () => {
  assert.throws(() => aggregateObservabilitySocialPulse([], {
    from: '2026-12-01T00:00:00.000Z', to: '2026-12-10T00:00:00.000Z'
  }), /seven-day window/u);
});


test('normalizes structured Workers Observability heartbeat rows and preserves query timestamps', () => {
  const rows = [{
    timestamp: Date.parse('2026-12-20T05:15:00.000Z'),
    source: {
      event: 'rusty-worker-step-batch-finished',
      heartbeatId: 'hb-observed-1',
      stepSummaries: [{
        socialPulse: {
          recentInteractions: [interaction({ heartbeatId: 'hb-observed-1' })],
          recentInteractionsOmitted: 2
        }
      }]
    }
  }];
  const normalized = normalizeObservabilitySocialPulseRows(rows);
  assert.equal(normalized.stats.normalisedHeartbeats, 1);
  assert.equal(normalized.heartbeats[0].heartbeatId, 'hb-observed-1');
  assert.equal(normalized.heartbeats[0].observedAt, '2026-12-20T05:15:00.000Z');
  assert.equal(normalized.heartbeats[0].recentInteractions.length, 1);
  assert.equal(normalized.heartbeats[0].recentInteractionsOmitted, 2);
  const aggregate = aggregateObservabilitySocialPulse(normalized.heartbeats);
  assert.equal(aggregate.interactions[0].firstObservedAt, '2026-12-20T05:15:00.000Z');
});

test('normalizes JSON-string sources and ignores unrelated or invalid rows explicitly', () => {
  const rows = [
    { timestamp: Date.parse('2026-12-20T05:15:00.000Z'), source: JSON.stringify({
      event: 'rusty-worker-step-batch-finished', heartbeatId: 'hb-string', scheduledTime: '2026-12-20T05:15:00.000Z',
      stepSummaries: [{ socialPulse: { recentInteractions: [interaction()], recentInteractionsOmitted: 0 } }]
    }) },
    { timestamp: Date.now(), source: { event: 'rusty-error-detected' } },
    { timestamp: Date.now(), source: '{not-json' },
    { timestamp: Date.now(), source: { event: 'rusty-worker-step-batch-finished', heartbeatId: 'hb-no-pulse', scheduledTime: '2026-12-20T05:15:00.000Z', stepSummaries: [] } }
  ];
  const normalized = normalizeObservabilitySocialPulseRows(rows);
  assert.equal(normalized.heartbeats.length, 1);
  assert.deepEqual(normalized.stats, {
    inputRows: 4,
    normalisedHeartbeats: 1,
    normalisedSummaryRows: 2,
    ignoredRows: 1,
    invalidSourceRows: 1,
    rowsWithoutSocialPulse: 1,
    rowsWithoutHeartbeatId: 0,
    rowsWithoutScheduledTime: 0,
    rowsWithoutObservationTime: 0,
    truncatedRows: 0,
    normalizationIncomplete: true
  });
});

test('does not treat an absent or malformed timestamp as a real observation time', () => {
  const normalized = normalizeObservabilitySocialPulseRows([{
    source: {
      event: 'rusty-worker-step-batch-finished', heartbeatId: 'hb-no-time', scheduledTime: '2026-12-20T05:15:00.000Z',
      stepSummaries: [{ socialPulse: { recentInteractions: [interaction()], recentInteractionsOmitted: 0 } }]
    }
  }]);
  assert.equal(normalized.heartbeats[0].observedAt, null);
  const aggregate = aggregateObservabilitySocialPulse(normalized.heartbeats);
  assert.equal(aggregate.interactions[0].firstObservedAt, null);
});


test('counts a checked empty inbox as a Social Pulse heartbeat without inventing interactions', () => {
  const normalized = normalizeObservabilitySocialPulseRows([{
    timestamp: Date.parse('2026-12-20T05:20:00.000Z'),
    source: {
      event: 'rusty-worker-step-batch-finished', heartbeatId: 'hb-empty', scheduledTime: '2026-12-20T05:20:00.000Z',
      stepSummaries: [{ socialPulse: { status: 'checked', recentInteractions: [], recentInteractionsOmitted: 0 } }]
    }
  }]);
  const aggregate = aggregateObservabilitySocialPulse(normalized.heartbeats, {
    from: '2026-12-20T05:00:00.000Z', to: '2026-12-20T06:00:00.000Z'
  });
  assert.equal(aggregate.heartbeatsWithSocialPulse, 1);
  assert.equal(aggregate.uniqueInteractionCount, 0);
  assert.equal(aggregate.coverageStatus, 'bounded-query-complete');
});


test('normalizes bounded Observability event rows and preserves heartbeat, timestamp and omission metadata', () => {
  const source = {
    event: 'rusty-worker-step-batch-finished',
    heartbeatId: 'hb-normalized',
    scheduledTime: '2026-12-20T05:30:00.000Z',
    stepSummaries: [{
      socialPulse: {
        recentInteractions: [interaction({ notificationId: 'n-normalized', eventId: 'e-normalized' })],
        recentInteractionsOmitted: 2
      }
    }, {
      socialPulse: {
        recentInteractions: [interaction({ notificationId: 'n-second', eventId: 'e-second' })],
        recentInteractionsOmitted: 1
      }
    }]
  };
  const result = normalizeObservabilitySocialPulseRows([{
    timestamp: Date.parse('2026-12-20T05:30:00.000Z'),
    source: JSON.stringify(source)
  }]);
  assert.equal(result.stats.inputRows, 1);
  assert.equal(result.stats.normalisedHeartbeats, 1);
  assert.equal(result.heartbeats[0].heartbeatId, 'hb-normalized');
  assert.equal(result.heartbeats[0].observedAt, '2026-12-20T05:30:00.000Z');
  assert.equal(result.heartbeats[0].recentInteractions.length, 2);
  assert.equal(result.heartbeats[0].recentInteractionsOmitted, 3);
});

test('extracts a safe exact-heartbeat work summary without actor IDs or private identifiers', () => {
  const result = normalizeObservabilitySocialPulseRows([{
    timestamp: Date.parse('2026-12-20T05:45:02.000Z'),
    source: {
      event: 'rusty-worker-step-batch-finished',
      eventId: 'event-batch-1',
      heartbeatId: 'hb-summary-1',
      scheduledTime: '2026-12-20T05:45:00.000Z',
      cron: '15,45 * * * *',
      status: 'completed-with-holds',
      operationMode: 'online',
      finished: true,
      stepCount: 2,
      publicWrites: 2,
      preflightDurationMs: 2,
      runtimeInitDurationMs: 7,
      stepBatchDurationMs: 30,
      stepDurationMsTotal: 25,
      stepDurationMsMax: 15,
      durationMs: 37,
      stepSummaries: [{
        step: 1,
        durationMs: 15,
        status: 'completed-with-holds',
        action: 'discussion-first',
        researchProfile: 'b',
        researchProfileStatus: 'completed-with-warnings',
        publicWrites: 2,
        ordinaryCommentsSent: 1,
        research: {
          discussionsFound: 5,
          threadsChecked: 3,
          commentsQueued: 2,
          commentsSkipped: 1,
          firstPassAccepted: 1,
          firstPassFailures: 1,
          repairedAccepted: 0,
          feedScans: { attempted: 3, checked: 2, deferred: 1 },
          discussionSources: [{ source: 'search', status: 'available' }, { source: 'community', status: 'deferred' }]
        },
        notifications: {
          replyJobsCreated: 1,
          draftAttempts: 1,
          draftAccepted: 0,
          draftFailures: 1,
          pendingWork: 2,
          pageCursorPersisted: true,
          pageCursorAdvanced: false,
          pageCursorHasMore: true,
          inboxReadFailed: false
        },
        socialPulse: {
          interactions: 3,
          repeatActors: 1,
          newFollowers: 1,
          pendingCount: 2,
          recentInteractions: [{
            actorId: 'private-actor-id',
            notificationId: 'private-notification-id',
            actorName: 'PublicAccount',
            type: 'comment',
            contentPreview: 'A public reply with api_key=do-not-leak',
            replyStatus: 'awaiting reply',
            receivedAt: '2026-12-20T05:44:00.000Z'
          }]
        },
        internalActionBudget: {
          actionBudget: { used: 12, dailyLimit: 45, remaining: 33 },
          sharedBudget: { used: 40, dailyLimit: 55, remaining: 15 }
        },
        notificationReplyBudget: { actionBudget: { used: 3, dailyLimit: 15, remaining: 12 } },
        sharedCommentReplyBudget: { sharedBudget: { used: 40, dailyLimit: 55, remaining: 15 } },
        scheduledPost: { editorialTotal: 8.5, editorialPassed: true, qaFailures: { repeatedOpening: 1 } }
      }]
    }
  }]);
  const summary = result.heartbeatSummaries[0];
  assert.equal(summary.heartbeatId, 'hb-summary-1');
  assert.equal(summary.scheduledTime, '2026-12-20T05:45:00.000Z');
  assert.equal(summary.observedAt, '2026-12-20T05:45:02.000Z');
  assert.equal(summary.publicWrites, 2);
  assert.equal(summary.preflightDurationMs, 2);
  assert.equal(summary.runtimeInitDurationMs, 7);
  assert.equal(summary.stepBatchDurationMs, 30);
  assert.equal(summary.stepDurationMsTotal, 25);
  assert.equal(summary.stepDurationMsMax, 15);
  assert.equal(summary.durationMs, 37);
  assert.equal(summary.stepSummaries[0].durationMs, 15);
  assert.equal(summary.stepSummaries[0].researchProfile, 'b');
  assert.equal(summary.stepSummaries[0].researchProfileStatus, 'completed-with-warnings');
  assert.equal(summary.stepSummaries[0].research.discussionsFound, 5);
  assert.equal(summary.stepSummaries[0].research.feedScans.attempted, 3);
  assert.equal(summary.stepSummaries[0].research.discussionSources.length, 2);
  assert.equal(summary.stepSummaries[0].notifications.pageCursorAdvanced, false);
  assert.equal(summary.stepSummaries[0].sharedCommentReplyBudget.sharedBudget.remaining, 15);
  assert.equal(summary.stepSummaries[0].socialPulse.recentInteractions[0].actorName, 'PublicAccount');
  assert.equal(summary.stepSummaries[0].socialPulse.recentInteractions[0].contentPreview, 'A public reply with api_key=[redacted]');
  const encoded = JSON.stringify(summary);
  assert.equal(encoded.includes('private-actor-id'), false);
  assert.equal(encoded.includes('private-notification-id'), false);
  assert.equal(encoded.includes('do-not-leak'), false);
});

test('normalizer ignores unrelated events and reports rows without Social Pulse telemetry', () => {
  const result = normalizeObservabilitySocialPulseRows([
    { timestamp: Date.now(), source: { event: 'some-other-event' } },
    { timestamp: Date.now(), source: { event: 'rusty-worker-step-batch-finished', heartbeatId: 'hb-empty', scheduledTime: '2026-12-20T05:45:00.000Z', stepSummaries: [] } }
  ]);
  assert.equal(result.heartbeats.length, 0);
  assert.equal(result.heartbeatSummaries.length, 1);
  assert.equal(result.heartbeatSummaries[0].heartbeatId, 'hb-empty');
  assert.equal(result.stats.ignoredRows, 1);
  assert.equal(result.stats.rowsWithoutSocialPulse, 1);
  assert.equal(result.stats.invalidSourceRows, 0);
  assert.equal(result.stats.normalizationIncomplete, false);
});

test('normalizer marks malformed source JSON instead of silently inventing heartbeat data', () => {
  const result = normalizeObservabilitySocialPulseRows([
    { timestamp: Date.now(), source: '{not-json' },
    { timestamp: Date.now(), source: null }
  ]);
  assert.equal(result.heartbeats.length, 0);
  assert.equal(result.stats.invalidSourceRows, 1);
  assert.equal(result.stats.ignoredRows, 1);
});


test('marks truncated Cloudflare event payloads as partial relationship evidence', () => {
  const normalized = normalizeObservabilitySocialPulseRows([{
    timestamp: Date.parse('2026-12-20T05:25:00.000Z'),
    $workers: { truncated: true },
    source: {
      event: 'rusty-worker-step-batch-finished', heartbeatId: 'hb-truncated', scheduledTime: '2026-12-20T05:25:00.000Z',
      stepSummaries: [{ socialPulse: { recentInteractions: [interaction()], recentInteractionsOmitted: 0 } }]
    }
  }]);
  assert.equal(normalized.stats.truncatedRows, 1);
  assert.equal(normalized.stats.normalizationIncomplete, true);
  const aggregate = aggregateObservabilitySocialPulse(normalized.heartbeats, {
    from: '2026-12-20T05:00:00.000Z', to: '2026-12-20T06:00:00.000Z',
    normalizationIncomplete: normalized.stats.normalizationIncomplete
  });
  assert.equal(aggregate.coverageStatus, 'partial');
  assert.equal(aggregate.truncatedHeartbeats, 1);
});

test('normalization incompleteness cannot be hidden by an otherwise complete-looking snapshot', () => {
  const aggregate = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T05:15:00.000Z', [interaction()])
  ], {
    from: '2026-12-20T05:00:00.000Z', to: '2026-12-20T06:00:00.000Z',
    normalizationIncomplete: true
  });
  assert.equal(aggregate.coverageStatus, 'partial');
  assert.equal(aggregate.normalizationIncomplete, true);
});


test('marks a missing previous Observability checkpoint as a history gap', () => {
  const aggregate = aggregateObservabilitySocialPulse([
    heartbeat('hb-1', '2026-12-20T05:15:00.000Z', [interaction()])
  ], {
    from: '2026-12-20T05:00:00.000Z', to: '2026-12-20T06:00:00.000Z',
    historyGap: true
  });
  assert.equal(aggregate.coverageStatus, 'partial');
  assert.equal(aggregate.historyGap, true);
});
