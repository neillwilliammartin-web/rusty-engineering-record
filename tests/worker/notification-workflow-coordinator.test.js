import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeartbeatWorkflowEnvelope } from '../../src/worker/workflow-envelope.js';
import {
  runNotificationHomeActivityStep,
  runNotificationInboxItemStep,
  runNotificationInboxPageReadStep,
  runNotificationInboxPageWorkflow,
  runNotificationInboxPageCursorCommitStep,
  runNotificationCommentWorkUnitStep,
  runNotificationCommentCursorCommitStep,
  runNotificationPostQueueSelectionStep,
  runNotificationPostSelectionWorkflow,
  runNotificationReplyAcknowledgementStep,
  runNotificationReplySelectionStep,
  runNotificationReplyDraftStep,
  notificationCommentWorkUnitId,
  MAX_NOTIFICATION_POST_QUEUE_RESULT_BYTES,
  notificationPostQueueResultByteLength
} from '../../src/worker/notification-workflow-coordinator.js';

function snapshot({ scopeId = 'heartbeat-scope', workProfile = 'b', notificationUsed = 0, coreUsed = 0 } = {}) {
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
    const used = name === 'notifications' ? notificationUsed : name === 'core-reads' ? coreUsed : 0;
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

const COMMENT_POST_ID = 'post-comment-workflow-1';

function commentEnvelope({
  ordinal = 0,
  pageCursor = null,
  postNotifiedCommentIds = ['comment-1'],
  homeReportedCount = 0,
  homeLatestAt = null,
  notificationUsed = 2,
  phase = 'notification-comment',
  workUnitKind = 'notification-comment'
} = {}) {
  const state = {
    postId: COMMENT_POST_ID,
    pageCursor,
    ordinal,
    postNotifiedCommentIds,
    homeReportedCount,
    homeLatestAt,
    eventType: 'comment_reply'
  };
  const recordId = workUnitKind === 'notification-comment'
    ? notificationCommentWorkUnitId(COMMENT_POST_ID, pageCursor, ordinal)
    : notificationCommentWorkUnitId(COMMENT_POST_ID, pageCursor, 'commit');
  return createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase,
    workUnit: { kind: workUnitKind, recordId },
    cursor: { notificationComment: state },
    subrequestBudgetSnapshot: snapshot({ notificationUsed })
  });
}

test('supplementary home activity is read only after the primary inbox is drained', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const factoryCalls = [];
  const outcome = await runNotificationHomeActivityStep({
    step,
    envelope: initial,
    env: {},
    runtimeFactory(_env, options) {
      factoryCalls.push(options);
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ coreUsed: 1 }),
        ports: {
          notifications: {
            async readHomeActivityWorkUnit() {
              return {
                status: 'available',
                rows: [{ postId: 'post-home-1', newNotificationCount: 2, latestAt: '2026-12-21T22:40:00.000Z' }]
              };
            }
          }
        }
      };
    }
  });
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);
  assert.equal(factoryCalls[0].subrequestBudgetSnapshot.lanes['core-reads'].used, 0);
  assert.equal(outcome.status, 'available');
  assert.deepEqual(outcome.homeActivityRows, [{
    postId: 'post-home-1', newNotificationCount: 2, latestAt: '2026-12-21T22:40:00.000Z'
  }]);
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.stepCount, initial.stepCount + 1);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes['core-reads'].used, 1);
  assert.ok(outcome.envelope.completedWorkUnitKeys.includes('notification-home:home'));
});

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


function pageEnvelope({ scopeId = 'heartbeat-scope', workProfile = 'b',
  subrequestBudgetSnapshot = snapshot({ scopeId, workProfile }) } = {}) {
  return createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId,
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile,
    phase: 'notification-page',
    workUnit: { kind: 'notification-page', recordId: 'inbox-page' },
    cursor: { pageCursor: 'page-current' },
    subrequestBudgetSnapshot
  });
}

function pageWorkflowEnvelope({ scopeId = 'heartbeat-scope', workProfile = 'b',
  subrequestBudgetSnapshot = snapshot({ scopeId, workProfile }), cursor = 'page-1' } = {}) {
  return createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId,
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile,
    phase: 'preflight',
    workUnit: null,
    cursor: { notificationPageCursor: cursor },
    subrequestBudgetSnapshot
  });
}

test('notification inbox page read is one durable step and persists only deduplicated public events', async () => {
  const step = durableStep();
  const initial = pageEnvelope({ subrequestBudgetSnapshot: snapshot({ notificationUsed: 2 }) });
  const factoryCalls = [];
  const input = {
    step,
    envelope: initial,
    cursor: 'page-current',
    limit: 10,
    checkedAt: '2026-12-21T22:45:01.000Z',
    env: {},
    runtimeFactory(_env, options) {
      factoryCalls.push(options);
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async readInboxPageWorkUnit(args) {
              assert.deepEqual(args, { cursor: 'page-current', limit: 10 });
              return {
                status: 'available',
                page: {
                  publicItems: [
                    { id: 'event-1', type: 'mention' }
                  ],
                  nextCursor: 'page-next',
                  hasMore: true
                }
              };
            }
          }
        }
      };
    }
  };
  const outcome = await runNotificationInboxPageReadStep(input);
  assert.equal(outcome.status, 'available');
  assert.deepEqual(outcome.page.items, [{ id: 'event-1', type: 'mention' }]);
  assert.equal(outcome.envelope.phase, 'notification-item');
  assert.deepEqual(outcome.envelope.workUnit, { kind: 'notification-item', recordId: 'event-1' });
  assert.deepEqual(outcome.envelope.cursor, {
    pageCursorAtStart: 'page-current',
    nextPageCursor: 'page-next',
    hasMore: true,
    itemIndex: 0,
    itemCount: 1
  });
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 3);
  assert.equal(factoryCalls.length, 1);
  assert.equal(factoryCalls[0].subrequestBudgetSnapshot.lanes.notifications.used, 2);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('notification inbox page Workflow replay reuses the durable page without a second inbox read', async () => {
  const step = durableStep();
  let runtimeCreations = 0;
  const input = {
    step,
    envelope: pageEnvelope(),
    cursor: 'page-current',
    env: {},
    runtimeFactory() {
      runtimeCreations += 1;
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 1 }),
        ports: {
          notifications: {
            async readInboxPageWorkUnit() {
              return {
                status: 'available',
                page: { publicItems: [{ id: 'event-1', type: 'mention' }], nextCursor: null, hasMore: false }
              };
            }
          }
        }
      };
    }
  };
  const first = await runNotificationInboxPageReadStep(input);
  const replay = await runNotificationInboxPageReadStep(input);
  assert.deepEqual(replay.page, first.page);
  assert.deepEqual(replay.envelope, first.envelope);
  assert.equal(runtimeCreations, 1);
  assert.equal(step.calls.length, 2);
});

test('notification inbox page Workflow deferral keeps the inbox-page work unit active', async () => {
  const outcome = await runNotificationInboxPageReadStep({
    step: durableStep(),
    envelope: pageEnvelope(),
    cursor: 'page-current',
    env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 10 }),
        ports: {
          notifications: {
            async readInboxPageWorkUnit() {
              return { status: 'deferred', reason: 'protected-request-budget-exhausted', notSent: true };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'deferred');
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.deepEqual(outcome.envelope.workUnit, { kind: 'notification-page', recordId: 'inbox-page' });
  assert.equal(outcome.page, null);
});


function pageFullWorkflowEnvelope({ notificationUsed = 1, cursor = 'page-1' } = {}) {
  return createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: cursor },
    subrequestBudgetSnapshot: snapshot({ notificationUsed })
  });
}

function pageRuntimeFactory({ events, calls, commitResult } = {}) {
  return (_env, options) => {
    calls.runtimeOptions.push(options);
    const incoming = options.subrequestBudgetSnapshot;
    let currentSnapshot = incoming;
    return {
      getSubrequestBudgetSnapshot: () => currentSnapshot,
      ports: {
        notifications: {
          async getInboxPageCursorWorkUnit() {
            calls.cursorReads.push(true);
            return 'page-1';
          },
          async readInboxPageWorkUnit(input) {
            calls.reads.push(input);
            currentSnapshot = snapshot({
              scopeId: options.budgetScopeId,
              workProfile: options.workProfile,
              notificationUsed: incoming.lanes.notifications.used + 1
            });
            return {
              status: 'available',
              page: {
                publicItems: events,
                nextCursor: 'page-2',
                hasMore: true
              }
            };
          },
          async persistInboxItemWorkUnit(input) {
            calls.persisted.push(input.item.id);
            return {
              status: 'persisted',
              persisted: true,
              notificationId: 'moltbook-inbox-notification:' + input.item.id,
              category: 'reply'
            };
          },
          async commitInboxPageWorkUnit(input) {
            calls.commits.push(input);
            return commitResult ?? {
              status: 'committed',
              pageCursorHasMore: true,
              pageCursorPersisted: true
            };
          }
        }
      }
    };
  };
}

function pageCalls() {
  return { runtimeOptions: [], cursorReads: [], reads: [], persisted: [], commits: [] };
}

test('fresh notification Workflow restores its saved inbox cursor before the first page GET', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'preflight',
    subrequestBudgetSnapshot: snapshot()
  });
  const outcome = await runNotificationInboxPageWorkflow({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory: pageRuntimeFactory({
      events: [{ id: 'event-resumed', type: 'mention' }],
      calls
    })
  });
  assert.equal(outcome.status, 'completed');
  assert.deepEqual(calls.cursorReads, [true]);
  assert.deepEqual(calls.reads, [{ cursor: 'page-1', limit: 10 }]);
  assert.deepEqual(calls.commits, [{
    pageFullyProcessed: true,
    pageCursorAtStart: 'page-1',
    nextPageCursor: 'page-2',
    hasMore: true
  }]);
});

test('inbox page Workflow persists each public event in its own step and commits cursor last', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const events = [
    { id: 'event-page-one', type: 'comment_reply', content: 'public one' },
    { id: 'event-page-two', type: 'mention', content: 'public two' }
  ];
  const outcome = await runNotificationInboxPageWorkflow({
    step,
    envelope: pageFullWorkflowEnvelope(),
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory: pageRuntimeFactory({ events, calls })
  });
  assert.equal(outcome.status, 'completed');
  assert.equal(outcome.processedItems, 2);
  assert.equal(outcome.pageReadStatus, 'available');
  assert.equal(outcome.pageItemCount, 2);
  assert.equal(outcome.pagePostCount, 0);
  assert.equal(outcome.notificationItemsPersisted, 2);
  assert.equal(outcome.notificationUnclassifiedItems, 0);
  assert.deepEqual(outcome.notificationCategoryCounts, { reply: 2 });
  assert.equal(outcome.pageHasMore, true);
  assert.equal(outcome.pageFullyProcessed, true);
  assert.equal(outcome.persistedPageCursor, 'page-2');
  assert.deepEqual(calls.reads, [{ cursor: 'page-1', limit: 10 }]);
  assert.deepEqual(calls.persisted, ['event-page-one', 'event-page-two']);
  assert.deepEqual(calls.commits, [{
    pageFullyProcessed: true,
    pageCursorAtStart: 'page-1',
    nextPageCursor: 'page-2',
    hasMore: true
  }]);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 2);
  assert.deepEqual(calls.runtimeOptions.map(x => x.subrequestBudgetSnapshot.lanes.notifications.used), [1, 2, 2, 2]);
  assert.equal(step.calls.length, 4, 'one page read, two event saves, then one cursor commit');
  assert.ok(step.calls.every(call => call.options.retries.limit === 0));
});

test('failed inbox event leaves the page cursor uncommitted after earlier deterministic saves', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const events = [
    { id: 'event-page-one', type: 'mention' },
    { id: 'event-page-two', type: 'mention' }
  ];
  const runtimeFactory = (_env, options) => {
    calls.runtimeOptions.push(options);
    const used = options.subrequestBudgetSnapshot.lanes.notifications.used;
    return {
      getSubrequestBudgetSnapshot: () => options.subrequestBudgetSnapshot,
      ports: {
        notifications: {
          async readInboxPageWorkUnit() {
            return { status: 'available', page: { publicItems: events, nextCursor: 'page-2', hasMore: true } };
          },
          async persistInboxItemWorkUnit({ item }) {
            calls.persisted.push(item.id);
            if (item.id === 'event-page-two') throw new Error('durable save unavailable');
            return { status: 'persisted', persisted: true, notificationId: item.id, category: 'mention' };
          },
          async commitInboxPageWorkUnit(input) {
            calls.commits.push(input);
            return { status: 'committed', pageCursorHasMore: true };
          }
        }
      }
    };
  };
  await assert.rejects(runNotificationInboxPageWorkflow({
    step,
    envelope: pageFullWorkflowEnvelope(),
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory
  }), /durable save unavailable/u);
  assert.deepEqual(calls.persisted, ['event-page-one', 'event-page-two']);
  assert.equal(calls.commits.length, 0, 'cursor commit must not run while an event is unfinished');
});

test('inbox page Workflow replay reuses page, item and cursor step results without recreating runtimes', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const events = [
    { id: 'event-replay-one', type: 'mention' },
    { id: 'event-replay-two', type: 'mention' }
  ];
  const input = {
    step,
    envelope: pageFullWorkflowEnvelope(),
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory: pageRuntimeFactory({ events, calls })
  };
  const first = await runNotificationInboxPageWorkflow(input);
  const replay = await runNotificationInboxPageWorkflow(input);
  assert.equal(first.status, 'completed');
  assert.equal(replay.status, 'completed');
  assert.deepEqual(replay.envelope, first.envelope);
  assert.equal(calls.reads.length, 1);
  assert.equal(calls.persisted.length, 2);
  assert.equal(calls.commits.length, 1);
  assert.equal(calls.runtimeOptions.length, 4);
  assert.equal(step.calls.length, 8, 'the four named steps are replayed from durable results');
});


test('held inbox page keeps the consumed request budget while leaving the durable cursor unchanged', async () => {
  const step = durableStep();
  let persisted = 0;
  let committed = 0;
  const outcome = await runNotificationInboxPageWorkflow({
    step,
    envelope: pageFullWorkflowEnvelope({ notificationUsed: 1 }),
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory(_env, options) {
      const next = snapshot({
        scopeId: options.budgetScopeId,
        workProfile: options.workProfile,
        notificationUsed: options.subrequestBudgetSnapshot.lanes.notifications.used + 1
      });
      return {
        getSubrequestBudgetSnapshot: () => next,
        ports: {
          notifications: {
            async readInboxPageWorkUnit() {
              return {
                status: 'failed',
                reason: 'notification-inbox-read-failed',
                error: {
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
                }
              };
            },
            async persistInboxItemWorkUnit() { persisted += 1; return { status: 'persisted' }; },
            async commitInboxPageWorkUnit() { committed += 1; return { status: 'committed' }; }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'failed');
  assert.equal(outcome.pageReadStatus, 'failed');
  assert.deepEqual(outcome.error, {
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
  });
  assert.equal(outcome.error.platformHint, undefined);
  assert.equal(outcome.error.message, undefined);
  assert.equal(JSON.stringify(outcome).includes('private-cursor'), false);
  assert.equal(JSON.stringify(outcome).includes('PRIVATE_NOTIFICATION_TEXT'), false);
  assert.equal(JSON.stringify(outcome).includes('PRIVATE_HINT'), false);
  assert.equal(outcome.pageItemCount, 0);
  assert.equal(outcome.pageHasMore, null);
  assert.equal(outcome.pageFullyProcessed, null);
  assert.equal(outcome.envelope.stepCount, 1);
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'page-1');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 2);
  assert.equal(persisted, 0);
  assert.equal(committed, 0);
});


test('unclassified inbox events remain durable and prevent the page cursor from advancing', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const runtimeFactory = (_env, options) => {
    calls.runtimeOptions.push(options);
    return {
      getSubrequestBudgetSnapshot: () => options.subrequestBudgetSnapshot,
      ports: {
        notifications: {
          async readInboxPageWorkUnit() {
            return {
              status: 'available',
              page: {
                publicItems: [{ id: 'unknown-event', type: 'future_event_type' }],
                nextCursor: 'page-2',
                hasMore: true
              }
            };
          },
          async persistInboxItemWorkUnit({ item }) {
            calls.persisted.push(item.id);
            return {
              status: 'persisted-unclassified',
              persisted: true,
              notificationId: 'moltbook-inbox-notification:' + item.id,
              category: 'unclassified'
            };
          },
          async commitInboxPageWorkUnit(input) {
            calls.commits.push(input);
            return { status: 'held', reason: 'inbox-page-work-incomplete', pageCursorHasMore: true };
          }
        }
      }
    };
  };
  const outcome = await runNotificationInboxPageWorkflow({
    step,
    envelope: pageFullWorkflowEnvelope(),
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory
  });
  assert.equal(outcome.status, 'held');
  assert.deepEqual(calls.persisted, ['unknown-event']);
  assert.equal(calls.commits.length, 1);
  assert.equal(calls.commits[0].pageFullyProcessed, false);
  assert.equal(outcome.envelope.workUnit, null,
    'a durably recorded unknown event holds the inbox cursor without blocking unrelated research work');
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'page-1');
});


test('a confirmed new_follower item is retired before the inbox page cursor advances', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const pending = await runNotificationInboxPageWorkflow({
    step,
    envelope: pageFullWorkflowEnvelope(),
    env: {},
    now: '2026-12-23T20:45:01.000Z',
    deferCursorCommit: true,
    runtimeFactory(_env, options) {
      const next = snapshot({
        scopeId: options.budgetScopeId,
        workProfile: options.workProfile,
        notificationUsed: options.subrequestBudgetSnapshot.lanes.notifications.used + 1
      });
      return {
        getSubrequestBudgetSnapshot: () => next,
        ports: {
          notifications: {
            async readInboxPageWorkUnit() {
              return {
                status: 'available',
                page: {
                  publicItems: [{
                    id: 'observed-follower-event',
                    type: 'new_follower',
                    created_at: '2026-12-23T20:17:04.970Z'
                  }],
                  nextCursor: 'page-2',
                  hasMore: true
                }
              };
            },
            async persistInboxItemWorkUnit({ item }) {
              calls.persisted.push(item.id);
              return {
                status: 'persisted-and-retired',
                persisted: true,
                notificationId: 'moltbook-inbox-notification:' + item.id,
                category: 'follower',
                retired: true
              };
            }
          }
        }
      };
    }
  });
  assert.equal(pending.status, 'pending-cursor-commit');
  assert.deepEqual(calls.persisted, ['observed-follower-event']);
  assert.equal(pending.pageCommit.pageFullyProcessed, true);

  const committed = await runNotificationInboxPageCursorCommitStep({
    step,
    envelope: pending.envelope,
    pageCommit: pending.pageCommit,
    env: {},
    runtimeFactory(_env, options) {
      const next = snapshot({
        scopeId: options.budgetScopeId,
        workProfile: options.workProfile,
        notificationUsed: options.subrequestBudgetSnapshot.lanes.notifications.used + 1
      });
      return {
        getSubrequestBudgetSnapshot: () => next,
        ports: {
          notifications: {
            async commitInboxPageWorkUnit(input) {
              calls.commits.push(input);
              return {
                status: 'committed',
                pageCursorPersisted: true,
                pageCursorAdvanced: true,
                pageCursorHasMore: true
              };
            }
          }
        }
      };
    }
  });
  assert.equal(committed.status, 'committed');
  assert.equal(calls.commits.length, 1);
  assert.equal(calls.commits[0].pageFullyProcessed, true);
  assert.equal(committed.envelope.cursor.notificationPageCursor, 'page-2');
});

test('a terminal inbox page retains its starting cursor in the Workflow envelope', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261222004500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-22T00:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: 'page-2' },
    subrequestBudgetSnapshot: snapshot()
  });
  const outcome = await runNotificationInboxPageCursorCommitStep({
    step,
    envelope: initial,
    pageCommit: {
      pageCursorAtStart: 'page-2',
      nextCursor: null,
      hasMore: false,
      pageFullyProcessed: true
    },
    env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async commitInboxPageWorkUnit(input) {
              assert.equal(input.pageCursorAtStart, 'page-2');
              assert.equal(input.nextPageCursor, null);
              assert.equal(input.hasMore, false);
              return {
                status: 'committed',
                pageCursorPersisted: true,
                pageCursorAdvanced: false,
                pageCursorHasMore: true,
                scanCursorReset: false,
                atomic: false
              };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'committed');
  assert.equal(outcome.persistedPageCursor, 'page-2');
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'page-2');
  assert.equal(outcome.envelope.cursor.nextNotificationPageCursor, null);
  assert.equal(outcome.envelope.cursor.notificationPageHasMore, false);
});

test('an inbox item without confirmed persistence holds the page cursor', async () => {
  const step = durableStep();
  const calls = pageCalls();
  const baseFactory = pageRuntimeFactory({
    events: [{ id: 'unpersisted-event', type: 'mention' }],
    calls,
    commitResult: {
      status: 'held',
      reason: 'inbox-page-work-incomplete',
      pageCursorPersisted: null,
      pageCursorHasMore: true
    }
  });
  const runtimeFactory = (env, options) => {
    const runtime = baseFactory(env, options);
    runtime.ports.notifications.persistInboxItemWorkUnit = async ({ item }) => {
      calls.persisted.push(item.id);
      return {
        status: 'private-excluded',
        persisted: false,
        notificationId: null,
        category: 'private-message'
      };
    };
    return runtime;
  };
  const outcome = await runNotificationInboxPageWorkflow({
    step,
    envelope: pageFullWorkflowEnvelope(),
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory
  });
  assert.equal(outcome.status, 'held');
  assert.deepEqual(calls.persisted, ['unpersisted-event']);
  assert.equal(calls.commits.length, 1);
  assert.equal(calls.commits[0].pageFullyProcessed, false);
  assert.equal(outcome.envelope.cursor.notificationPageCursor, 'page-1');
});


test('one public post comment is one zero-retry Workflow unit and carries the budget snapshot', async () => {
  const step = durableStep();
  const initial = commentEnvelope();
  const factoryCalls = [];
  const postWorkItem = {
    postId: COMMENT_POST_ID,
    postNotifiedCommentIds: ['comment-1', 'comment-2'],
    homeReportedCount: 2,
    homeLatestAt: '2026-12-21T22:40:00.000Z',
    eventType: 'comment_reply',
    pendingNotifications: [{
      commentId: 'comment-2',
      authorName: 'Ada',
      content: 'Saved public comment context',
      receivedAt: '2026-12-21T22:40:00.000Z',
      parentCommentId: null,
      eventType: 'comment_reply'
    }]
  };
  const outcome = await runNotificationCommentWorkUnitStep({
    step, envelope: initial, postId: COMMENT_POST_ID, postWorkItem,
    now: '2026-12-21T22:45:02.000Z', env: {},
    runtimeFactory(_env, options) {
      factoryCalls.push(options);
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: { notifications: { async processCommentWorkUnit(input) {
          assert.equal(input.postId, COMMENT_POST_ID);
          assert.equal(input.limit, 50);
          assert.deepEqual(input.postNotifiedCommentIds, ['comment-1', 'comment-2']);
          assert.equal(input.homeReportedCount, 2);
          assert.deepEqual(input.pendingNotifications, postWorkItem.pendingNotifications);
          assert.equal(input.homeLatestAt, '2026-12-21T22:40:00.000Z');
          return {
            status: 'processed',
            processed: { commentId: 'comment-1', notificationId: 'notification-comment:comment-1' },
            checkpoint: { cursor: null, nextCursor: 'comment-next', hasMoreSelected: false, hasMorePages: true, limit: 50 }
          };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'processed');
  assert.equal(outcome.envelope.phase, 'notification-cursor-commit');
  assert.equal(outcome.envelope.workUnit.kind, 'notification-page');
  assert.equal(outcome.envelope.cursor.notificationComment.expectedCursor, null);
  assert.equal(outcome.envelope.cursor.notificationComment.nextCursor, 'comment-next');
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 3);
  assert.equal(factoryCalls[0].subrequestBudgetSnapshot.lanes.notifications.used, 2);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('a notification comment Workflow step persists only a bounded compact result for a large source page', async () => {
  const step = {
    calls: [],
    async do(name, options, callback) {
      const result = await callback();
      this.calls.push({ name, options, result });
      return result;
    }
  };
  const largePageItems = Array.from({ length: 50 }, (_, index) => ({
    id: 'comment-' + index,
    content: 'x'.repeat(16_000)
  }));
  const largeProcessedIds = Array.from({ length: 200 }, (_, index) => 'processed-' + index);
  await runNotificationCommentWorkUnitStep({
    step,
    envelope: commentEnvelope(),
    postId: COMMENT_POST_ID,
    now: '2026-12-21T22:45:02.000Z',
    env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async processCommentWorkUnit() {
              return {
                status: 'processed',
                reason: 'r'.repeat(10_000),
                processed: {
                  commentId: 'comment-1',
                  notificationId: 'notification-comment:comment-1'
                },
                read: { page: { items: largePageItems } },
                checkpoint: {
                  cursor: 'comment-page-1',
                  nextCursor: 'comment-page-2',
                  processedCommentIds: largeProcessedIds,
                  hasMoreSelected: false,
                  hasMorePages: true,
                  limit: 50
                }
              };
            }
          }
        }
      };
    }
  });
  const saved = step.calls[0].result;
  assert.equal(saved.reason.length, 160);
  assert.equal(saved.checkpoint.cursor, 'comment-page-1');
  assert.equal(saved.checkpoint.nextCursor, 'comment-page-2');
  assert.equal(saved.checkpoint.processedCommentIds, undefined);
  assert.equal(saved.read, undefined);
  assert.ok(new TextEncoder().encode(JSON.stringify(saved)).byteLength < 2_000);
});

test('a processed comment with more selected comments schedules the next deterministic comment unit', async () => {
  const outcome = await runNotificationCommentWorkUnitStep({
    step: durableStep(), envelope: commentEnvelope(), postId: COMMENT_POST_ID,
    now: '2026-12-21T22:45:02.000Z', env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: { notifications: { async processCommentWorkUnit() {
          return {
            status: 'processed',
            processed: { commentId: 'comment-1' },
            checkpoint: { cursor: 'comment-page-1', nextCursor: 'comment-page-2', hasMoreSelected: true, hasMorePages: true, limit: 50 }
          };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'processed');
  assert.equal(outcome.envelope.phase, 'notification-comment');
  assert.equal(outcome.envelope.workUnit.kind, 'notification-comment');
  assert.equal(outcome.envelope.cursor.notificationComment.ordinal, 1);
  assert.equal(outcome.envelope.cursor.notificationComment.pageCursor, 'comment-page-1');
});

test('a deferred comment unit retains its work identity and consumed request budget', async () => {
  const initial = commentEnvelope();
  const outcome = await runNotificationCommentWorkUnitStep({
    step: durableStep(), envelope: initial, postId: COMMENT_POST_ID,
    now: '2026-12-21T22:45:02.000Z', env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 10 }),
        ports: { notifications: { async processCommentWorkUnit() {
          return { status: 'deferred', reason: 'protected-request-budget-exhausted', checkpoint: null };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'deferred');
  assert.deepEqual(outcome.envelope.workUnit, initial.workUnit);
  assert.equal(outcome.envelope.stepCount, 1);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 10);
});

test('a retry-marked comment read is a completed durable unit with its retry state preserved', async () => {
  const initial = commentEnvelope();
  const outcome = await runNotificationCommentWorkUnitStep({
    step: durableStep(),
    envelope: initial,
    postId: COMMENT_POST_ID,
    now: '2026-12-21T22:45:02.000Z',
    env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: { notifications: { async processCommentWorkUnit() {
          return {
            status: 'retry-marked',
            checkpoint: {
              cursor: null,
              nextCursor: null,
              hasMoreSelected: false,
              hasMorePages: false,
              readFailed: true,
              limit: 50
            }
          };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'retry-marked');
  assert.equal(outcome.envelope.phase, 'notification-cursor-commit');
  assert.equal(outcome.envelope.workUnit.kind, 'notification-page');
  assert.equal(outcome.commentResult.checkpoint.readFailed, true);
});

test('comment cursor commit is a separate guarded durable step', async () => {
  const step = durableStep();
  const initial = commentEnvelope({ phase: 'notification-cursor-commit', workUnitKind: 'notification-page' });
  const outcome = await runNotificationCommentCursorCommitStep({
    step, envelope: initial, env: {},
    runtimeFactory(_env, options) {
      return {
        getSubrequestBudgetSnapshot: () => options.subrequestBudgetSnapshot,
        ports: { notifications: { async commitCommentPageWorkUnit(input) {
          assert.equal(input.postId, COMMENT_POST_ID);
          assert.equal(input.expectedCursor, null);
          return { status: 'committed', committed: true, cursor: 'comment-next', hasMorePages: true };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'committed');
  assert.equal(outcome.envelope.phase, 'notification-comment');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.cursor.notificationComment.pageCursor, 'comment-next');
  assert.equal(outcome.envelope.cursor.notificationComment.hasMorePages, true);
  assert.equal(step.calls[0].options.retries.limit, 0);
});

test('a blocked comment cursor commit leaves the commit work unit active', async () => {
  const initial = commentEnvelope({ phase: 'notification-cursor-commit', workUnitKind: 'notification-page' });
  const outcome = await runNotificationCommentCursorCommitStep({
    step: durableStep(), envelope: initial, env: {},
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 2 }),
        ports: { notifications: { async commitCommentPageWorkUnit() {
          return { status: 'pending-comments', committed: false };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'pending-comments');
  assert.deepEqual(outcome.envelope.workUnit, initial.workUnit);
  assert.equal(outcome.envelope.phase, 'notification-cursor-commit');
});


test('supplementary home activity is only allowed after the inbox cursor is drained', async () => {
  const step = durableStep();
  const initialSnapshot = snapshot({ workProfile: 'a' });
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221231500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T23:15:00.000Z',
    workProfile: 'a',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: initialSnapshot
  });
  const beforeInbox = createHeartbeatWorkflowEnvelope({
    ...initial,
    phase: 'preflight',
    cursor: null
  });
  await assert.rejects(
    runNotificationHomeActivityStep({
      step,
      envelope: beforeInbox,
      env: {},
      runtimeFactory() { throw new Error('home read must not construct a runtime before inbox drain'); }
    }),
    /deferred until the primary inbox is drained/
  );
  assert.equal(step.calls.length, 0);
  const rows = [{
    postId: 'home-post-1',
    newNotificationCount: 2,
    latestAt: '2026-12-21T23:14:00.000Z'
  }];
  let receivedSnapshot;
  const nextSnapshot = {
    ...initialSnapshot,
    lanes: {
      ...initialSnapshot.lanes,
      'core-reads': { name: 'core-reads', limit: 5, used: 1, remaining: 4 }
    }
  };
  const outcome = await runNotificationHomeActivityStep({
    step,
    envelope: initial,
    env: {},
    runtimeFactory(_env, options) {
      receivedSnapshot = options.subrequestBudgetSnapshot;
      return {
        getSubrequestBudgetSnapshot: () => nextSnapshot,
        ports: {
          notifications: {
            async readHomeActivityWorkUnit() {
              return { status: 'available', rows };
            }
          }
        }
      };
    }
  });

  assert.deepEqual(receivedSnapshot, initialSnapshot);
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);
  assert.equal(outcome.status, 'available');
  assert.deepEqual(outcome.homeActivityRows, rows);
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.equal(outcome.envelope.workUnit, null);
  assert.deepEqual(outcome.envelope.subrequestBudgetSnapshot, nextSnapshot);
});


test('post queue selection is one zero-retry durable step and keeps post inventories out of the envelope', async () => {
  const step = durableStep();
  const initialSnapshot = snapshot({ notificationUsed: 2, coreUsed: 1 });
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: 'page-2' },
    subrequestBudgetSnapshot: initialSnapshot
  });
  const homeActivityRows = [{
    postId: 'home-post-1',
    newNotificationCount: 2,
    latestAt: '2026-12-21T22:40:00.000Z'
  }];
  const posts = [{
    postId: 'home-post-1',
    postNotifiedCommentIds: ['comment-1', 'comment-2'],
    homeReportedCount: 2,
    homeLatestAt: '2026-12-21T22:40:00.000Z',
    eventType: 'comment_reply',
    pageCursor: null,
    processedCommentIds: [],
    isPrioritizedRetry: false,
    pendingNotifications: [{
      commentId: 'comment-1',
      authorName: 'Ada',
      content: 'A saved public comment',
      receivedAt: '2026-12-21T22:40:00.000Z',
      parentCommentId: null,
      eventType: 'comment_reply'
    }],
    pendingNotificationCount: 1,
    pendingNotificationsTruncated: false,
    isPrioritizedRetry: false
  }];
  const nextSnapshot = snapshot({ notificationUsed: 2, coreUsed: 1 });
  const factoryCalls = [];
  const outcome = await runNotificationPostQueueSelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    homeActivityRows,
    runtimeFactory(_env, options) {
      factoryCalls.push(options);
      return {
        getSubrequestBudgetSnapshot: () => nextSnapshot,
        ports: {
          notifications: {
            async selectPostQueueWorkUnit(input) {
              assert.equal(input.checkedAt, '2026-12-21T22:45:01.000Z');
              assert.equal(input.limit, 9);
              assert.deepEqual(input.homeActivityRows, homeActivityRows);
              return {
                status: 'available',
                posts,
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'home-post-1',
                pendingNotificationRecordsLoaded: 4,
                pendingNotificationsSelected: 2,
                retryStatesLoaded: 1
              };
            }
          }
        }
      };
    }
  });

  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);
  assert.deepEqual(factoryCalls[0].subrequestBudgetSnapshot, initialSnapshot);
  assert.equal(outcome.status, 'available');
  assert.deepEqual(outcome.posts, [{
    postId: 'home-post-1',
    postNotifiedCommentIds: ['comment-1', 'comment-2'],
    homeReportedCount: 2,
    homeLatestAt: '2026-12-21T22:40:00.000Z',
    eventType: 'comment_reply',
    pageCursor: null,
    pendingNotificationCount: 1,
    isPrioritizedRetry: false,
    pendingNotificationsTruncated: false
  }]);
  assert.equal(outcome.posts[0].pendingNotifications, undefined);
  assert.equal(outcome.posts[0].processedCommentIds, undefined);
  assert.equal(outcome.hasMore, false);
  assert.equal(outcome.nextScanCursor, 'home-post-1');
  assert.equal(outcome.envelope.stepCount, initial.stepCount + 1);
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.equal(outcome.envelope.workUnit, null);
  assert.deepEqual(outcome.envelope.subrequestBudgetSnapshot, nextSnapshot);
  const durableResultBytes = notificationPostQueueResultByteLength({
    status: outcome.status,
    reason: outcome.reason,
    posts: outcome.posts,
    hasMore: outcome.hasMore,
    remainingCount: outcome.remainingCount,
    nextScanCursor: outcome.nextScanCursor,
    pendingNotificationRecordsLoaded: outcome.pendingNotificationRecordsLoaded,
    pendingNotificationsSelected: outcome.pendingNotificationsSelected,
    retryStatesLoaded: outcome.retryStatesLoaded,
    subrequestBudgetSnapshot: outcome.envelope.subrequestBudgetSnapshot
  });
  assert.ok(durableResultBytes <= MAX_NOTIFICATION_POST_QUEUE_RESULT_BYTES);
  assert.equal(JSON.stringify(outcome.envelope).includes('comment-1'), false);
  assert.equal(JSON.stringify(outcome.envelope).includes('home-post-1'), false);
  assert.equal(JSON.stringify(outcome.envelope).includes('A saved public comment'), false);
});

test('post queue strips unbounded comment bodies and processed IDs before durable serialization', async () => {
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const posts = Array.from({ length: 9 }, (_, postIndex) => ({
    postId: 'bounded-post-' + postIndex,
    postNotifiedCommentIds: Array.from({ length: 200 }, (_, commentIndex) => {
      const suffix = String(commentIndex).padStart(10, '0');
      return 'p' + postIndex + '-' + 'c'.repeat(160 - 2 - String(postIndex).length - suffix.length) + suffix;
    }),
    homeReportedCount: 0,
    homeLatestAt: null,
    eventType: null,
    pageCursor: null,
    processedCommentIds: Array.from({ length: 500 }, (_, commentIndex) =>
      'x'.repeat(150) + String(commentIndex).padStart(10, '0')),
    pendingNotificationCount: 200,
    pendingNotifications: postIndex < 3 ? Array.from({ length: 10 }, (_, commentIndex) => ({
      commentId: 'saved-' + postIndex + '-' + commentIndex,
      authorName: 'Public author',
      content: 'x'.repeat(16_000),
      receivedAt: '2026-12-21T22:40:00.000Z',
      parentCommentId: null,
      eventType: 'comment_reply'
    })) : [],
    pendingNotificationsTruncated: true
  }));
  const outcome = await runNotificationPostQueueSelectionStep({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: { notifications: { async selectPostQueueWorkUnit() {
          return { status: 'available', posts, hasMore: false, remainingCount: 0, nextScanCursor: null };
        } } }
      };
    }
  });
  assert.equal(outcome.posts.length, 9);
  assert.equal(outcome.posts.every(post => post.postNotifiedCommentIds.length === 200), true);
  assert.equal(outcome.posts.every(post => post.pendingNotificationCount === 200), true);
  assert.equal(outcome.posts.every(post => post.pendingNotifications === undefined), true);
  assert.equal(outcome.posts.every(post => post.processedCommentIds === undefined), true);
  assert.equal(outcome.posts.every(post => post.pendingNotificationsTruncated === true), true);
  const durableResultBytes = notificationPostQueueResultByteLength({
    status: outcome.status,
    reason: outcome.reason,
    posts: outcome.posts,
    hasMore: outcome.hasMore,
    remainingCount: outcome.remainingCount,
    nextScanCursor: outcome.nextScanCursor,
    pendingNotificationRecordsLoaded: outcome.pendingNotificationRecordsLoaded,
    pendingNotificationsSelected: outcome.pendingNotificationsSelected,
    retryStatesLoaded: outcome.retryStatesLoaded,
    subrequestBudgetSnapshot: outcome.envelope.subrequestBudgetSnapshot
  });
  assert.ok(durableResultBytes <= MAX_NOTIFICATION_POST_QUEUE_RESULT_BYTES);
});

test('notification post queue uses UTF-8 byte length and rejects non-ASCII durable identifiers', async () => {
  assert.ok(notificationPostQueueResultByteLength({ value: 'a'.repeat(131_072) }) < MAX_NOTIFICATION_POST_QUEUE_RESULT_BYTES);
  assert.ok(notificationPostQueueResultByteLength({ value: '😀'.repeat(131_072) }) > MAX_NOTIFICATION_POST_QUEUE_RESULT_BYTES);
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  await assert.rejects(() => runNotificationPostQueueSelectionStep({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: { notifications: { async selectPostQueueWorkUnit() {
          return {
            status: 'available',
            posts: [{
              postId: 'é'.repeat(80),
              postNotifiedCommentIds: [],
              homeReportedCount: 0,
              pendingNotificationCount: 0
            }],
            hasMore: false,
            remainingCount: 0,
            nextScanCursor: null
          };
        } } }
      };
    }
  }), /invalid post ID/u);
});

test('post selection processes one post through every comment page before committing the scan cursor', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const pendingNotifications = [{
    commentId: 'saved-comment-1',
    authorName: 'Ada',
    content: 'A saved public comment',
    receivedAt: '2026-12-21T22:40:00.000Z',
    parentCommentId: null,
    eventType: 'comment_reply'
  }];
  let commentReads = 0;
  let commentCommits = 0;
  let scanCursorCommits = 0;
  const outcome = await runNotificationPostSelectionWorkflow({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    homeActivityRows: [],
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 4, coreUsed: 1 }),
        ports: {
          notifications: {
            async selectPostQueueWorkUnit() {
              return {
                status: 'available',
                posts: [{
                  postId: 'post-queue-1',
                  postNotifiedCommentIds: ['saved-comment-1'],
                  homeReportedCount: 1,
                  homeLatestAt: '2026-12-21T22:40:00.000Z',
                  eventType: 'comment_reply',
                  pageCursor: null,
                  processedCommentIds: [],
                  pendingNotifications,
                  pendingNotificationCount: 1,
                  pendingNotificationsTruncated: false
                }],
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'post-queue-1'
              };
            },
            async processCommentWorkUnit(input) {
              commentReads += 1;
              assert.equal(input.postId, 'post-queue-1');
              assert.equal(input.pendingNotifications, null);
              assert.deepEqual(input.postNotifiedCommentIds, ['saved-comment-1']);
              return {
                status: 'processed',
                processed: { commentId: 'saved-comment-1' },
                checkpoint: commentReads === 1
                  ? { cursor: null, nextCursor: 'comment-page-2', hasMoreSelected: false, hasMorePages: true, limit: 50 }
                  : { cursor: 'comment-page-2', nextCursor: null, hasMoreSelected: false, hasMorePages: false, limit: 50 }
              };
            },
            async commitCommentPageWorkUnit(input) {
              commentCommits += 1;
              assert.equal(input.postId, 'post-queue-1');
              return {
                status: 'committed',
                committed: true,
                cursor: commentCommits === 1 ? 'comment-page-2' : null,
                hasMorePages: commentCommits === 1
              };
            },
            async commitPostQueueWorkUnit(input) {
              scanCursorCommits += 1;
              assert.equal(input.nextScanCursor, 'post-queue-1');
              return { status: 'committed', committed: true, scanCursor: 'post-queue-1' };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'reply-work-pending');
  assert.equal(outcome.replyWorkPendingCount, 1);
  assert.equal(outcome.postsProcessed, 1);
  assert.equal(commentReads, 2);
  assert.equal(commentCommits, 2);
  assert.equal(scanCursorCommits, 1);
  assert.equal(outcome.envelope.stepCount, 6);
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.completedWorkUnitKeys.length, 6);
});

test('a failed comment read does not reprocess the same saved notification twice in one heartbeat', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261225051500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-25T05:15:00.000Z',
    workProfile: 'a',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot({ workProfile: 'a' })
  });
  let commentReads = 0;
  let commentCommits = 0;
  let scanCursorCommits = 0;
  const processedThisWakeInputs = [];
  const readFailedInputs = [];
  const outcome = await runNotificationPostSelectionWorkflow({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-25T05:15:01.000Z',
    homeActivityRows: [],
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({
          workProfile: 'a',
          notificationUsed: 4 + commentReads,
          coreUsed: 1
        }),
        ports: {
          notifications: {
            async selectPostQueueWorkUnit() {
              return {
                status: 'available',
                posts: [{
                  postId: 'post-saved-retry',
                  postNotifiedCommentIds: ['saved-comment-1'],
                  homeReportedCount: 8,
                  homeLatestAt: '2026-12-25T05:14:00.000Z',
                  eventType: 'comment_reply',
                  pageCursor: null,
                  processedCommentIds: [],
                  pendingNotifications: null,
                  pendingNotificationCount: 1,
                  pendingNotificationsTruncated: false
                }],
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'post-saved-retry'
              };
            },
            async processCommentWorkUnit(input) {
              commentReads += 1;
              processedThisWakeInputs.push(input.processedCommentIdsThisWake);
              readFailedInputs.push(input.readFailedPrevious);
              assert.equal(input.postId, 'post-saved-retry');
              if (commentReads === 1) {
                assert.deepEqual(input.processedCommentIdsThisWake, []);
                return {
                  status: 'processed',
                  processed: {
                    commentId: 'saved-comment-1',
                    notificationId: 'moltbook-notification:saved-comment-1'
                  },
                  checkpoint: {
                    cursor: null,
                    nextCursor: null,
                    hasMoreSelected: true,
                    hasMorePages: false,
                    readFailed: true,
                    limit: 50
                  }
                };
              }
              assert.deepEqual(input.processedCommentIdsThisWake, ['saved-comment-1']);
              return {
                status: 'no-eligible-comment',
                reason: 'no-eligible-comment',
                checkpoint: {
                  cursor: null,
                  nextCursor: null,
                  hasMoreSelected: true,
                  hasMorePages: false,
                  readFailed: true,
                  limit: 50
                }
              };
            },
            async commitCommentPageWorkUnit() {
              commentCommits += 1;
              return { status: 'committed', committed: true, cursor: null, hasMorePages: false };
            },
            async commitPostQueueWorkUnit() {
              scanCursorCommits += 1;
              return { status: 'committed', committed: true, scanCursor: 'post-saved-retry' };
            }
          }
        }
      };
    }
  });
  assert.equal(commentReads, 2);
  assert.deepEqual(processedThisWakeInputs, [[], ['saved-comment-1']]);
  assert.deepEqual(readFailedInputs, [false, true]);
  assert.equal(commentCommits, 0, 'the failed full-thread read keeps its comment cursor unadvanced');
  assert.equal(scanCursorCommits, 0, 'the incomplete comment page keeps the global scan cursor unadvanced');
  assert.equal(outcome.status, 'held');
  assert.equal(outcome.envelope.workUnit.kind, 'notification-comment');
  assert.equal(outcome.envelope.cursor.notificationComment.ordinal, 1);
});

test('a deferred post comment prevents both comment and global scan cursor advancement', async () => {
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  let commentCommits = 0;
  let scanCursorCommits = 0;
  const outcome = await runNotificationPostSelectionWorkflow({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 10 }),
        ports: {
          notifications: {
            async selectPostQueueWorkUnit() {
              return {
                status: 'available',
                posts: [{
                  postId: 'post-held',
                  postNotifiedCommentIds: [],
                  homeReportedCount: 0,
                  pageCursor: null,
                  processedCommentIds: [],
                  pendingNotifications: []
                }],
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'post-held'
              };
            },
            async processCommentWorkUnit() {
              return { status: 'deferred', reason: 'protected-request-budget-exhausted', checkpoint: null };
            },
            async commitCommentPageWorkUnit() {
              commentCommits += 1;
              return { status: 'committed', committed: true, cursor: null, hasMorePages: false };
            },
            async commitPostQueueWorkUnit() {
              scanCursorCommits += 1;
              return { status: 'committed', committed: true };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'deferred');
  assert.equal(commentCommits, 0);
  assert.equal(scanCursorCommits, 0);
  assert.equal(outcome.envelope.workUnit.kind, 'notification-comment');
});
test('Profile B notification comment pages stop at the bounded slice and preserve the next cursor', async () => {
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  let commentReads = 0;
  let commentCommits = 0;
  let scanCursorCommits = 0;
  const outcome = await runNotificationPostSelectionWorkflow({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    limit: 1,
    maxCommentWorkUnits: 1,
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async selectPostQueueWorkUnit() {
              return {
                status: 'available',
                posts: [{
                  postId: 'post-bounded',
                  postNotifiedCommentIds: [],
                  homeReportedCount: 0,
                  pageCursor: null,
                  processedCommentIds: [],
                  pendingNotifications: [],
                  pendingNotificationCount: 0
                }],
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'post-bounded'
              };
            },
            async processCommentWorkUnit() {
              commentReads += 1;
              return {
                status: 'no-eligible-comment',
                checkpoint: {
                  cursor: null,
                  nextCursor: 'comment-page-2',
                  hasMoreSelected: false,
                  hasMorePages: true,
                  limit: 50
                }
              };
            },
            async commitCommentPageWorkUnit() {
              commentCommits += 1;
              return { status: 'committed', committed: true, cursor: 'comment-page-2', hasMorePages: true };
            },
            async commitPostQueueWorkUnit() {
              scanCursorCommits += 1;
              return { status: 'committed', committed: true, scanCursor: 'post-bounded' };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'more-pending');
  assert.equal(outcome.reason, 'notification-comment-work-budget-exhausted');
  assert.equal(outcome.commentWorkUnitsProcessed, 1);
  assert.equal(commentReads, 1);
  assert.equal(commentCommits, 1);
  assert.equal(scanCursorCommits, 0, 'the global post cursor cannot advance before every comment page is processed');
  assert.equal(outcome.envelope.phase, 'notification-comment');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.cursor.notificationComment.pageCursor, 'comment-page-2');
});

test('a later deferred prioritised retry does not undo an earlier normal post cursor commit', async () => {
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const scanCursorWrites = [];
  const commentCursorWrites = [];
  const outcome = await runNotificationPostSelectionWorkflow({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async selectPostQueueWorkUnit() {
              return {
                status: 'available',
                posts: [
                  {
                    postId: 'post-normal',
                    postNotifiedCommentIds: [],
                    homeReportedCount: 0,
                    pageCursor: null,
                    processedCommentIds: [],
                    pendingNotifications: [],
                    isPrioritizedRetry: false
                  },
                  {
                    postId: 'post-prioritised-retry',
                    postNotifiedCommentIds: [],
                    homeReportedCount: 0,
                    pageCursor: null,
                    processedCommentIds: [],
                    pendingNotifications: [],
                    isPrioritizedRetry: true
                  }
                ],
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'post-normal'
              };
            },
            async processCommentWorkUnit(input) {
              if (input.postId === 'post-prioritised-retry') {
                return { status: 'deferred', reason: 'protected-request-budget-exhausted', checkpoint: null };
              }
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
            async commitCommentPageWorkUnit(input) {
              commentCursorWrites.push(input.postId);
              return { status: 'committed', committed: true, cursor: null, hasMorePages: false };
            },
            async commitPostQueueWorkUnit(input) {
              scanCursorWrites.push(input.nextScanCursor);
              return { status: 'committed', committed: true, scanCursor: input.nextScanCursor };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'deferred');
  assert.deepEqual(commentCursorWrites, ['post-normal']);
  assert.deepEqual(scanCursorWrites, ['post-normal']);
  assert.equal(outcome.envelope.workUnit.kind, 'notification-comment');
  assert.equal(outcome.envelope.cursor.notificationComment.postId, 'post-prioritised-retry');
});

test('reports saved reply work as pending so the inbox page cannot be committed early', async () => {
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221234500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T23:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const events = [];
  const outcome = await runNotificationPostSelectionWorkflow({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T23:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async selectPostQueueWorkUnit() {
              return {
                status: 'available',
                posts: [{
                  postId: 'post-with-pending-reply',
                  postNotifiedCommentIds: ['saved-comment-1'],
                  homeReportedCount: 0,
                  pageCursor: null,
                  processedCommentIds: [],
                  pendingNotifications: [{
                    commentId: 'saved-comment-1',
                    authorName: 'Ada',
                    content: 'A saved public comment awaiting its reply job.',
                    receivedAt: '2026-12-21T23:40:00.000Z',
                    parentCommentId: null,
                    eventType: 'comment_reply'
                  }],
                  pendingNotificationCount: 1,
                  isPrioritizedRetry: false
                }],
                hasMore: false,
                remainingCount: 0,
                nextScanCursor: 'post-with-pending-reply'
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
              return { status: 'committed', committed: true, cursor: null, hasMorePages: false };
            },
            async commitPostQueueWorkUnit(input) {
              events.push('post-scan-cursor-commit');
              return { status: 'committed', committed: true, scanCursor: input.nextScanCursor };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'reply-work-pending');
  assert.equal(outcome.replyWorkPendingCount, 1);
  assert.deepEqual(events, [
    'comment-work-unit',
    'comment-cursor-commit',
    'post-scan-cursor-commit'
  ]);
});

test('verified reply acknowledgement is one zero-retry durable step and persists IDs only', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261222003000000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-22T00:30:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: 'page-2' },
    subrequestBudgetSnapshot: snapshot()
  });
  const calls = [];
  const result = await runNotificationReplyAcknowledgementStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-22T00:30:01.000Z',
    runtimeFactory(_env, options) {
      calls.push(options);
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 2 }),
        ports: {
          notifications: {
            async selectReplyAcknowledgementWorkUnit(input) {
              assert.equal(input.checkedAt, '2026-12-22T00:30:01.000Z');
              return {
                status: 'available',
                notificationId: 'moltbook-notification:verified',
                replyJobId: 'notification-reply:verified',
                renderedReadbackEvidence: {"available":true,"authoritative":true,"visible":true,"verified":true,"verificationStatus":"verified","renderedVerificationStatus":"verified","renderedBadgeEvidence":{"source":"public-post-page-html","found":true,"verified":true}}
              };
            },
            async acknowledgeReplyWorkUnit(input) {
              assert.deepEqual(input, {
                notificationId: 'moltbook-notification:verified',
                replyJobId: 'notification-reply:verified',
                acknowledgedAt: '2026-12-22T00:30:01.000Z',
                renderedReadbackEvidence: {"available":true,"authoritative":true,"visible":true,"verified":true,"verificationStatus":"verified","renderedVerificationStatus":"verified","renderedBadgeEvidence":{"source":"public-post-page-html","found":true,"verified":true}}
              });
              return {
                status: 'acknowledged',
                notificationId: input.notificationId,
                replyJobId: input.replyJobId,
                acknowledgedAt: input.acknowledgedAt
              };
            }
          }
        }
      };
    }
  });
  assert.equal(result.status, 'acknowledged');
  assert.equal(result.envelope.phase, 'notification-page');
  assert.equal(result.envelope.workUnit, null);
  assert.equal(result.envelope.cursor.notificationPageCursor, 'page-2');
  assert.equal(result.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 2);
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);
  assert.equal(JSON.stringify(result).includes('comment text'), false);

  const replay = await runNotificationReplyAcknowledgementStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-22T00:30:01.000Z',
    runtimeFactory() { throw new Error('durable acknowledgement replay must not repeat selection or D1 writes'); }
  });
  assert.deepEqual(replay, result);
  assert.equal(calls.length, 1);
});

test('reply selection is one zero-retry durable step and keeps only the selected notification ID in the envelope', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const selectedId = 'moltbook-notification:comment-reply-123';
  const outcome = await runNotificationReplySelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async selectReplyWorkUnit() {
              return { status: 'available', notificationId: selectedId, selectedCount: 2,
                expiredNotificationCount: 2, expiryWarnings: [] };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'available');
  assert.equal(outcome.notificationId, selectedId);
  assert.equal(outcome.selectedCount, 2);
  assert.equal(outcome.expiredNotificationCount, 2);
  assert.deepEqual(outcome.expiryWarnings, []);
  assert.equal(outcome.envelope.phase, 'notification-reply');
  assert.equal(outcome.envelope.workUnit.kind, 'notification-reply');
  assert.equal(outcome.envelope.cursor.notificationReply.notificationId, selectedId);
  assert.equal(JSON.stringify(outcome.envelope).includes('comment body'), false);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 3);
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);

  const replay = await runNotificationReplySelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() { throw new Error('replay must reuse the saved selection result'); }
  });
  assert.deepEqual(replay, outcome);
});

test('empty notification reply selection exposes expiry diagnostics and replays without another read', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  let selectorCalls = 0;
  const input = {
    step, envelope: initial, env: {}, now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async selectReplyWorkUnit() {
              selectorCalls += 1;
              return {
                status: 'empty', selectedCount: 0, expiredNotificationCount: 2,
                expiryWarnings: ['notification-expiry-write-failed']
              };
            }
          }
        }
      };
    }
  };
  const outcome = await runNotificationReplySelectionStep(input);
  assert.equal(outcome.status, 'empty');
  assert.equal(outcome.selectedCount, 0);
  assert.equal(outcome.expiredNotificationCount, 2);
  assert.deepEqual(outcome.expiryWarnings, ['notification-expiry-write-failed']);
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(JSON.stringify(outcome.envelope).includes('notification-expiry-write-failed'), false);
  assert.equal(step.calls[0].options.retries.limit, 0);
  const replay = await runNotificationReplySelectionStep({
    ...input, runtimeFactory() { throw new Error('replay must reuse the saved expiry diagnostics'); }
  });
  assert.deepEqual(replay, outcome);
  assert.equal(selectorCalls, 1);
});

test('one notification reply draft is a zero-retry durable step and stores no draft text in the envelope', async () => {
  const selectionStep = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const selected = await runNotificationReplySelectionStep({
    step: selectionStep,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async selectReplyWorkUnit() {
              return {
                status: 'available',
                notificationId: 'moltbook-notification:comment-reply-456',
                selectedCount: 1
              };
            }
          }
        }
      };
    }
  });
  const step = durableStep();
  let draftCalls = 0;
  const outcome = await runNotificationReplyDraftStep({
    step,
    envelope: selected.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({ notificationUsed: 3 }),
        ports: {
          notifications: {
            async draftReplyWorkUnit(input) {
              draftCalls += 1;
              assert.equal(input.notificationId, 'moltbook-notification:comment-reply-456');
              return {
                status: 'queued',
                jobId: 'notification-reply:comment-reply-456',
                draftAttempts: 1,
                draftAccepted: 1
              };
            }
          }
        }
      };
    }
  });
  assert.equal(outcome.status, 'queued');
  assert.equal(outcome.jobId, 'notification-reply:comment-reply-456');
  assert.equal(outcome.draftAttempts, 1);
  assert.equal(outcome.draftAccepted, 1);
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 3);
  assert.equal(JSON.stringify(outcome.envelope).includes('reply text'), false);
  assert.equal(step.calls.length, 1);
  assert.equal(step.calls[0].options.retries.limit, 0);

  const replay = await runNotificationReplyDraftStep({
    step,
    envelope: selected.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() { throw new Error('replay must not call the draft writer twice'); }
  });
  assert.deepEqual(replay, outcome);
  assert.equal(draftCalls, 1);
});

test('a durably held AI draft failure completes its unit so unrelated research is not starved', async () => {
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const selected = await runNotificationReplySelectionStep({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: { notifications: { async selectReplyWorkUnit() {
          return { status: 'available', notificationId: 'moltbook-notification:held', selectedCount: 1 };
        } } }
      };
    }
  });
  const outcome = await runNotificationReplyDraftStep({
    step: durableStep(),
    envelope: selected.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: { notifications: { async draftReplyWorkUnit() {
          return {
            status: 'held',
            reason: 'notification-draft-rejected-retryable',
            draftAttempts: 1,
            draftAccepted: 0,
            jobId: 'notification-reply:held'
          };
        } } }
      };
    }
  });
  assert.equal(outcome.status, 'held');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.phase, 'notification-page');
});

test('an unconfirmed notification-expiry marker keeps the selected reply ID durable for retry', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const notificationId = 'moltbook-notification:expiry-held';
  const selected = await runNotificationReplySelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async selectReplyWorkUnit() {
              return { status: 'available', notificationId, selectedCount: 1 };
            }
          }
        }
      };
    }
  });
  let draftCalls = 0;
  const draft = await runNotificationReplyDraftStep({
    step,
    envelope: selected.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async draftReplyWorkUnit() {
              draftCalls += 1;
              return {
                status: 'held',
                reason: 'notification-expiry-not-confirmed',
                jobId: null,
                draftAttempts: 0,
                draftAccepted: 0
              };
            }
          }
        }
      };
    }
  });
  assert.equal(draft.status, 'held');
  assert.equal(draft.envelope.phase, 'notification-reply');
  assert.equal(draft.envelope.workUnit.kind, 'notification-reply');
  assert.equal(draft.envelope.cursor.notificationReply.notificationId, notificationId);

  const selectionReplay = await runNotificationReplySelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() { throw new Error('replay must reuse the selected notification ID'); }
  });
  const draftReplay = await runNotificationReplyDraftStep({
    step,
    envelope: selectionReplay.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() { throw new Error('replay must reuse the held expiry result'); }
  });
  assert.deepEqual(draftReplay, draft);
  assert.equal(draftCalls, 1);
});

test('an unconfirmed notification-expiry marker keeps the selected reply ID durable for retry', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  const notificationId = 'moltbook-notification:expiry-held';
  const selected = await runNotificationReplySelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async selectReplyWorkUnit() {
              return { status: 'available', notificationId, selectedCount: 1 };
            }
          }
        }
      };
    }
  });
  let draftCalls = 0;
  const draft = await runNotificationReplyDraftStep({
    step,
    envelope: selected.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: {
          notifications: {
            async draftReplyWorkUnit() {
              draftCalls += 1;
              return {
                status: 'held',
                reason: 'notification-expiry-not-confirmed',
                jobId: null,
                draftAttempts: 0,
                draftAccepted: 0
              };
            }
          }
        }
      };
    }
  });
  assert.equal(draft.status, 'held');
  assert.equal(draft.envelope.phase, 'notification-reply');
  assert.equal(draft.envelope.workUnit.kind, 'notification-reply');
  assert.equal(draft.envelope.cursor.notificationReply.notificationId, notificationId);

  const selectionReplay = await runNotificationReplySelectionStep({
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    runtimeFactory() { throw new Error('replay must reuse the selected notification ID'); }
  });
  const draftReplay = await runNotificationReplyDraftStep({
    step,
    envelope: selectionReplay.envelope,
    env: {},
    now: '2026-12-21T22:45:02.000Z',
    runtimeFactory() { throw new Error('replay must reuse the held expiry result'); }
  });
  assert.deepEqual(draftReplay, draft);
  assert.equal(draftCalls, 1);
});

test('post queue selection replay reuses the saved inventory without another repository read', async () => {
  const step = durableStep();
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId: 'heartbeat-scope',
    scheduledAt: '2026-12-21T22:45:00.000Z',
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: { notificationPageCursor: null },
    subrequestBudgetSnapshot: snapshot()
  });
  let selections = 0;
  const input = {
    step,
    envelope: initial,
    env: {},
    now: '2026-12-21T22:45:01.000Z',
    homeActivityRows: [],
    runtimeFactory() {
      return {
        getSubrequestBudgetSnapshot: () => snapshot(),
        ports: { notifications: { async selectPostQueueWorkUnit() {
          selections += 1;
          return { status: 'available', posts: [], hasMore: false, remainingCount: 0, nextScanCursor: null };
        } } }
      };
    }
  };
  const first = await runNotificationPostQueueSelectionStep(input);
  const replay = await runNotificationPostQueueSelectionStep({
    ...input,
    runtimeFactory() { throw new Error('replay must reuse the durable queue selection'); }
  });
  assert.deepEqual(replay, first);
  assert.equal(selections, 1);
  assert.equal(step.calls.filter(call => call.options.retries.limit === 0).length, 2);
});

test('completed prioritised notification retries restore the page phase before reply acknowledgement', async () => {
  const scheduledAt = '2026-12-21T22:45:00.000Z';
  const scopeId = 'heartbeat-scope';
  const initial = createHeartbeatWorkflowEnvelope({
    heartbeatId: 'rusty-online-20261221224500000',
    scopeId,
    scheduledAt,
    workProfile: 'b',
    phase: 'notification-page',
    workUnit: null,
    cursor: {
      notificationPageCursor: 'saved-page-1',
      nextNotificationPageCursor: null,
      notificationPageHasMore: false
    },
    subrequestBudgetSnapshot: snapshot({ scopeId, workProfile: 'b' })
  });
  let scanCursorCommits = 0;
  const outcome = await runNotificationPostSelectionWorkflow({
    step: durableStep(),
    envelope: initial,
    env: {},
    now: scheduledAt,
    homeActivityRows: [],
    currentPagePostIds: [],
    runtimeFactory: (_env, options) => ({
      getSubrequestBudgetSnapshot: () => options.subrequestBudgetSnapshot,
      ports: {
        notifications: {
          async selectPostQueueWorkUnit() {
            return {
              status: 'available',
              posts: [{
                postId: 'prioritised-retry-post',
                postNotifiedCommentIds: [],
                homeReportedCount: 0,
                homeLatestAt: null,
                eventType: null,
                pageCursor: null,
                processedCommentIds: [],
                pendingNotifications: [],
                pendingNotificationCount: 0,
                pendingNotificationsTruncated: false,
                isPrioritizedRetry: true
              }],
              hasMore: false,
              remainingCount: 0,
              nextScanCursor: 'normal-scan-cursor'
            };
          },
          async processCommentWorkUnit() {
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
            return {
              status: 'committed',
              committed: true,
              cursor: null,
              hasMorePages: false
            };
          },
          async commitPostQueueWorkUnit() {
            scanCursorCommits += 1;
            return { status: 'committed', committed: true, scanCursor: 'normal-scan-cursor' };
          }
        }
      }
    })
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.envelope.workUnit, null);
  assert.equal(outcome.envelope.phase, 'notification-page');
  assert.equal(scanCursorCommits, 0, 'a prioritised retry must not advance the normal post scan cursor');
});

test('failed inbox page preserves safe upstream diagnostics without advancing its durable cursor', async () => {
  const upstreamError = {
    name: 'MoltbookApiError',
    code: 'GEO_BLOCKED',
    endpoint: '/api/v1/notifications?cursor=private-cursor',
    status: 403,
    platformError: 'geo_blocked',
    platformHint: 'This raw hint is deliberately not retained.',
    transportErrorName: 'FetchError',
    transportErrorCode: 'HTTP_403',
    transportErrorFingerprint: 'abcdef0123456789',
    fallbackHostTried: true,
    retryAttempts: 1,
    message: 'PRIVATE_NOTIFICATION_TEXT_MUST_NOT_BE_RECORDED'
  };
  const outcome = await runNotificationInboxPageReadStep({
    step: durableStep(),
    envelope: pageEnvelope({ subrequestBudgetSnapshot: snapshot({ notificationUsed: 1 }) }),
    cursor: 'page-current',
    limit: 10,
    env: {},
    runtimeFactory(_env, options) {
      return {
        getSubrequestBudgetSnapshot: () => snapshot({
          scopeId: options.budgetScopeId,
          workProfile: options.workProfile,
          notificationUsed: 2
        }),
        ports: {
          notifications: {
            async readInboxPageWorkUnit() {
              return {
                status: 'failed',
                reason: 'notification-inbox-read-failed',
                notSent: false,
                error: upstreamError
              };
            }
          }
        }
      };
    }
  });

  assert.equal(outcome.status, 'failed');
  assert.equal(outcome.reason, 'notification-inbox-read-failed');
  assert.equal(outcome.error.status, 403);
  assert.equal(outcome.error.platformError, 'geo_blocked');
  assert.equal(outcome.error.endpoint, '/api/v1/notifications');
  assert.equal(outcome.error.transportErrorFingerprint, 'abcdef0123456789');
  assert.equal(outcome.error.message, undefined);
  assert.equal(outcome.error.platformHint, undefined);
  assert.equal(outcome.envelope.cursor.pageCursor, 'page-current');
  assert.equal(outcome.envelope.completedWorkUnitKeys.length, 0);
  assert.equal(outcome.envelope.subrequestBudgetSnapshot.lanes.notifications.used, 2);
  assert.equal(JSON.stringify(outcome).includes('private-cursor'), false);
  assert.equal(JSON.stringify(outcome).includes('PRIVATE_NOTIFICATION_TEXT'), false);
});
