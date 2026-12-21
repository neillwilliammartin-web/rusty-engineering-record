import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';
import { runNotificationInboxItemStep } from '../../src/worker/notification-workflow-coordinator.js';

function snapshot({ scopeId = 'heartbeat-scope', workProfile = 'b', notificationUsed = 0 } = {}) {
  const limits = {
    'core-reads': 5,
    notifications: 10,
    'research-optional': workProfile === 'b' ? 1 : 4,
    'research-discovery': workProfile === 'b' ? 7 : 4,
    'research-thread-reads': 3,
    'public-actions': 8,
    'authoritative-readback': 7,
    'readback-recovery': 8
  };
  const lanes = Object.fromEntries(Object.entries(limits).map(([name, limit]) => {
    const used = name === 'notifications' ? notificationUsed : 0;
    return [name, { name, limit, used, remaining: limit - used }];
  }));
  return { version: 1, scopeId, workProfile, lanes };
}

function envelope({ id = 'event-1', scopeId = 'heartbeat-scope', workProfile = 'b',
  subrequestBudgetSnapshot = snapshot({ scopeId, workProfile }), cursor = { pageCursor: 'page-2', itemIndex: 0 } } = {}) {
  return createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId,
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile,
    phase: 'notification-item',
    workUnit: { kind: 'notification-item', recordId: id },
    cursor,
    subrequestBudgetSnapshot
  });
}

function durableStep() {
  const saved = new Map();
  const calls = [];
  return {
    calls,
    async do(name, options, callback) {
      calls.push({ name, options });
      if (!saved.has(name)) saved.set(name, await callback());
      return saved.get(name);
    }
  };
}

test('notification inbox item is one zero-retry durable step and carries its budget snapshot', async () => {
  const step = durableStep();
  const initial = envelope({ subrequestBudgetSnapshot: snapshot({ notificationUsed: 3 }) });
  const factoryCalls = [];
  const outcome = await runNotificationInboxItemStep({
    step,
    envelope: initial,
    item: { id: 'event-1', type: 'comment_reply', content: 'public content' },
    checkedAt: '2026-12-21T22:45:01.000Z',
    env: {},
    runtimeFactory(_env, options) {
      factoryCalls.push(options);
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 4 }),
        ports: {
          notifications: {
            async persistInboxItemWorkUnit(input) {
              assert.equal(input.item.id, 'event-1');
              assert.equal(input.checkedAt, '2026-12-21T22:45:01.000Z');
              return { status: 'persisted', persisted: true, notificationId: 'moltbook-inbox-notification:event-1', category: 'reply' };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'persisted');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.stepCount, 1);
  assert.deepEqual(outcome.envelope.completedWorkUnitKeys, ['notification-item:event-1']);
  assert.equal(outcome.envelope.cursor.itemIndex, 0);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 4);
  assert.equal(factoryCalls.length, 1);
  assert.equal(factoryCalls[0].subrequestBudgetSnapshot.lanes.notifications.used, 3);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('Workflow replay reuses the persisted inbox item result without recreating runtime or saving twice', async () => {
  const step = durableStep();
  const initial = envelope();
  let runtimeCreations = 0;
  const input = {
    step,
    envelope: initial,
    item: { id: 'event-1', type: 'mention' },
    checkedAt: '2026-12-21T22:45:01.000Z',
    env: {},
    runtimeFactory() {
      runtimeCreations += 1;
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async persistInboxItemWorkUnit() {
              return { status: 'already-persisted', persisted: true, notificationId: 'moltbook-inbox-notification:event-1', category: 'mention' };
            }
          }
        }
      };
    }
  };
  const first = await runNotificationInboxItemStep(input);
  const replay = await runNotificationInboxItemStep(input);
  assert.equal(first.status, 'already-persisted');
  assert.equal(replay.status, 'already-persisted');
  assert.deepEqual(replay.envelope, first.envelope);
  assert.equal(runtimeCreations, 1);
  assert.equal(step.calls.length, 2);
  assert.equal(step.calls[0].name, step.calls[1].name);
});

test('notification Workflow item rejects mismatched event identity before creating a runtime', async () => {
  let runtimeCreations = 0;
  await assert.rejects(runNotificationInboxItemStep({
    step: durableStep(),
    envelope: envelope({ id: 'expected-event' }),
    item: { id: 'different-event', type: 'mention' },
    checkedAt: '2026-12-21T22:45:01.000Z',
    env: {},
    runtimeFactory() { runtimeCreations += 1; }
  }), /identify the supplied inbox event/u);
  assert.equal(runtimeCreations, 0);
});

test('notification Workflow item keeps an unfamiliar event durably recorded but classified as held', async () => {
  const outcome = await runNotificationInboxItemStep({
    step: durableStep(),
    envelope: envelope(),
    item: { id: 'event-1', type: 'future_event_type' },
    checkedAt: '2026-12-21T22:45:01.000Z',
    env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async persistInboxItemWorkUnit() {
              return { status: 'persisted-unclassified', persisted: true, notificationId: 'moltbook-inbox-notification:event-1', category: 'unclassified' };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'persisted-unclassified');
  assert.equal(outcome.itemResult.category, 'unclassified');
  assert.equal(outcome.envelope.completedWorkUnitKeys[0], 'notification-item:event-1');
});
