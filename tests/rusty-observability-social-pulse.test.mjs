import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateObservabilitySocialPulse } from '../scripts/rusty-observability-social-pulse.mjs';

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
  assert.equal(result.queryWindow.from, null);
  assert.equal(result.queryWindow.to, null);
});
