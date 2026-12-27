import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeWorkflowPublicActionHeartbeatState } from '../../src/domain/workflow-heartbeat-state.js';

const heartbeatId = 'rusty-online-20261227031500000';
const activeRun = {
  runId: heartbeatId,
  startedAt: '2026-12-27T03:15:00.000Z',
  leaseExpiresAt: '2026-12-27T03:45:00.000Z'
};

test('workflow heartbeat-state merge carries the latest per-heartbeat counters into a fresh D1 read', () => {
  const persisted = {
    activeRun,
    commentActionsByHeartbeat: { heartbeatId: 'rusty-online-20261226234500000', count: 1 },
    notificationReplyActionsByHeartbeat: { heartbeatId: 'rusty-online-20261226214500000', count: 1 },
    lastPublicWriteAt: '2026-12-26T23:46:51.373Z',
    lastCommentLane: { dayUtc: '2026-12-26', lane: 'discussion', at: '2026-12-26T23:46:51.373Z' },
    postCountByUtcDate: { '2026-12-27': 0 }
  };
  const workflow = {
    activeRun: { ...activeRun, leaseExpiresAt: '2026-12-27T03:50:00.000Z' },
    commentActionsByHeartbeat: { heartbeatId, count: 1 },
    notificationReplyActionsByHeartbeat: { heartbeatId: 'rusty-online-20261226214500000', count: 1 },
    lastPublicWriteAt: '2026-12-27T03:16:16.778Z',
    lastCommentLane: { dayUtc: '2026-12-27', lane: 'discussion', at: '2026-12-27T03:16:16.778Z' },
    postCountByUtcDate: { '2026-12-27': 1 },
    postCountReadbackSlotAtByUtcDate: { '2026-12-27': '2026-12-27T03:15:00.000Z' },
    postCountReadbackStatusByUtcDate: { '2026-12-27': 'available' }
  };

  const merged = mergeWorkflowPublicActionHeartbeatState(persisted, workflow, heartbeatId);

  assert.deepEqual(merged.commentActionsByHeartbeat, { heartbeatId, count: 1 });
  assert.deepEqual(merged.notificationReplyActionsByHeartbeat, persisted.notificationReplyActionsByHeartbeat);
  assert.equal(merged.lastPublicWriteAt, '2026-12-27T03:16:16.778Z');
  assert.deepEqual(merged.lastCommentLane, workflow.lastCommentLane);
  assert.equal(merged.postCountByUtcDate['2026-12-27'], 1);
  assert.equal(merged.postCountReadbackStatusByUtcDate['2026-12-27'], 'available');
  assert.deepEqual(merged.activeRun, activeRun, 'fresh D1 lease remains authoritative');
});

test('workflow heartbeat-state merge is max-not-add and idempotent on replay', () => {
  const persisted = {
    activeRun,
    commentActionsByHeartbeat: { heartbeatId, count: 1 }
  };
  const workflow = {
    activeRun,
    commentActionsByHeartbeat: { heartbeatId, count: 2 }
  };

  const once = mergeWorkflowPublicActionHeartbeatState(persisted, workflow, heartbeatId);
  const twice = mergeWorkflowPublicActionHeartbeatState(once, workflow, heartbeatId);

  assert.deepEqual(once.commentActionsByHeartbeat, { heartbeatId, count: 2 });
  assert.deepEqual(twice.commentActionsByHeartbeat, { heartbeatId, count: 2 });
});

test('workflow heartbeat-state merge counts unique attempted action history by counter lane', () => {
  const persisted = {
    activeRun,
    commentActionsByHeartbeat: { heartbeatId, count: 0 },
    notificationReplyActionsByHeartbeat: { heartbeatId, count: 0 }
  };
  const workflow = {
    activeRun,
    commentActionsByHeartbeat: { heartbeatId, count: 1 },
    notificationReplyActionsByHeartbeat: { heartbeatId, count: 0 }
  };
  const history = [
    {
      actionId: 'thread-first',
      jobId: 'thread-first',
      actionKind: 'thread-participation',
      attempted: true,
      publicWrites: 0
    },
    {
      actionId: 'thread-second',
      jobId: 'thread-second',
      actionKind: 'ordinary-comment',
      attempted: false,
      publicWrites: 1
    },
    {
      actionId: 'thread-second',
      jobId: 'thread-second',
      actionKind: 'ordinary-comment',
      attempted: true,
      publicWrites: 1
    },
    {
      actionId: 'reply-first',
      jobId: 'reply-first',
      actionKind: 'notification-reply',
      attempted: true,
      publicWrites: 1
    },
    {
      actionId: 'reply-get-only',
      jobId: 'reply-get-only',
      actionKind: 'notification-reply',
      attempted: false,
      publicWrites: 0,
      readbackOnlyRecovery: true
    }
  ];

  const merged = mergeWorkflowPublicActionHeartbeatState(persisted, workflow, heartbeatId, history);

  assert.deepEqual(merged.commentActionsByHeartbeat, { heartbeatId, count: 2 },
    'two unique comment attempts are counted once even when the latest continuation snapshot has only one');
  assert.deepEqual(merged.notificationReplyActionsByHeartbeat, { heartbeatId, count: 1 },
    'notification replies use their own counter and GET-only recovery is excluded');
});

test('workflow heartbeat-state merge refuses a different active-run lease', () => {
  const persisted = { activeRun, commentActionsByHeartbeat: { heartbeatId, count: 0 } };
  const workflow = {
    activeRun: { ...activeRun, runId: 'rusty-online-other-run' },
    commentActionsByHeartbeat: { heartbeatId, count: 2 }
  };

  assert.equal(mergeWorkflowPublicActionHeartbeatState(persisted, workflow, heartbeatId, [{
    actionId: 'thread-other-lease',
    actionKind: 'thread-participation',
    attempted: true,
    publicWrites: 1
  }]), persisted);
});
