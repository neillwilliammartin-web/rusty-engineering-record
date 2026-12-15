import test from 'node:test';
import assert from 'node:assert/strict';
import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { getBudgetDecision } from '../../src/domain/resource-ledger.js';
import * as engine from '../../src/application/heartbeat-engine.js';
import { createScheduledHandler, OFFICIAL_CRON } from '../../src/worker/scheduled-handler.js';
import { createHarness } from '../helpers/heartbeat.js';

const COMMENT_KINDS = new Set(['ordinary-comment', 'notification-reply', 'thread-participation']);

test('48-Cron-wake day replay completes five posts, thirty community comments and fifteen notification replies through the scheduled handler', async () => {
  assert.equal(typeof engine.runHeartbeat, 'function');
  const start = Date.parse('2026-12-09T00:00:00.000Z');
  const day = '2026-12-09';
  const slots = createDailyPostSlots(day);
  const jobs = slots.map((slot, index) => createJob({
    id: 'post-' + (index + 1), idempotencyKey: slot.key, priority: 1,
    reason: slot.theme, kind: 'post', sourceId: slot.key,
    payload: { text: 'post for ' + slot.theme, title: 'Original ' + slot.theme }, scheduledAt: slot.scheduledAtUtc,
    createdAt: new Date(start).toISOString()
  }));
  for (let i = 1; i <= 30; i += 1) {
    jobs.push(createJob({
      id: 'comment-' + i, idempotencyKey: 'comment:' + i, priority: 2,
      reason: 'community reply', kind: 'ordinary-comment', sourceId: 'thread-' + i,
      payload: { text: 'comment ' + i },
      createdAt: new Date(start).toISOString(), scheduledAt: new Date(start).toISOString()
    }));
  }
  for (let i = 1; i <= 15; i += 1) {
    jobs.push(createJob({
      id: 'notification-' + i, idempotencyKey: 'notification:' + i, priority: 3,
      reason: 'mention reply', kind: 'notification-reply', sourceId: 'mention-' + i,
      payload: { text: 'reply ' + i },
      createdAt: new Date(start).toISOString(), scheduledAt: new Date(start).toISOString()
    }));
  }
  jobs.push(createJob({
    id: 'post-six', idempotencyKey: 'post:six', priority: 1, reason: 'daily cap',
    kind: 'post', sourceId: 'extra-slot', payload: { text: 'sixth post', title: 'Extra post' },
    scheduledAt: '2026-12-09T22:00:00.000Z',
    createdAt: new Date(start).toISOString()
  }));

  const h = createHarness({ now: new Date(start).toISOString(), visibleIds: jobs.map((item) => item.id) });
  let lastWriteAt = null;
  let maxPublicWritesPerHeartbeat = 0;
  let maxCommentsPerHeartbeat = 0;
  let totalHandlerSteps = 0;
  let totalHandlerWrites = 0;
  let checkedProfileCount = 0;
  const publicWriteLog = [];
  const triggerSummaries = [];

  // Exact production wrapper: 48 Cloudflare Cron wakes at :15 and :45.
  // Each wake can finish up to five saved work steps and enforces the 21-second gap.
  for (let trigger = 0; trigger < 48; trigger += 1) {
    const triggerMs = start + (15 + trigger * 30) * 60_000;
    const scheduledAt = new Date(triggerMs).toISOString();
    h.clock.set(scheduledAt);
    h.heartbeatState.nextHeartbeatAt = new Date(triggerMs + 30 * 60_000).toISOString();
    const logicalHeartbeatId = 'scheduled-wake-' + (trigger + 1);
    let writesThisHeartbeat = 0;
    let commentsThisHeartbeat = 0;
    let handlerProfileChecks = 0;

    const handler = createScheduledHandler({
      createRuntime: async () => ({
        async runScheduledStep({ runId, stepIndex }) {
          const result = await engine.runHeartbeat({
            runId,
            logicalHeartbeatId,
            leaseMs: 60_000,
            jobs,
            heartbeatState: h.heartbeatState,
            isContinuation: stepIndex > 0
          }, h.ports);

          if (result.publicWrites) {
            const writtenAt = h.clock.now();
            if (lastWriteAt) {
              assert.ok(Date.parse(writtenAt) - Date.parse(lastWriteAt) >= 21_000,
                'public writes must be separated by at least 21 seconds');
            }
            lastWriteAt = writtenAt;
            writesThisHeartbeat += result.publicWrites;
            totalHandlerWrites += result.publicWrites;
            publicWriteLog.push({
              jobId: result.job?.id ?? null,
              kind: result.job?.kind ?? null,
              at: writtenAt
            });
            if (COMMENT_KINDS.has(result.job?.kind)) commentsThisHeartbeat += result.publicWrites;
          }
          if (result.profileCheck) handlerProfileChecks += 1;

          return {
            ...result,
            ran: true,
            logicalHeartbeatId,
            heartbeatReport: {
              id: logicalHeartbeatId,
              status: result.status === 'idle' ? 'completed' : 'in-progress',
              finishedAt: result.status === 'idle' ? h.clock.now() : null
            }
          };
        }
      }),
      logger: null,
      sleep: async (milliseconds) => {
        assert.ok(milliseconds >= 21_000, 'handler must not wait less than 21 seconds after a possible write');
        h.clock.advanceBy(milliseconds);
      }
    });

    const result = await handler({
      cron: '15,45 * * * *',
      scheduledTime: triggerMs
    }, { offlineOnly: true });

    assert.ok(result.stepBatch.stepCount <= 2, 'no Cron invocation may run more than two work steps');
    totalHandlerSteps += result.stepBatch.stepCount;
    checkedProfileCount += handlerProfileChecks;
    maxPublicWritesPerHeartbeat = Math.max(maxPublicWritesPerHeartbeat, writesThisHeartbeat);
    maxCommentsPerHeartbeat = Math.max(maxCommentsPerHeartbeat, commentsThisHeartbeat);
    triggerSummaries.push({
      trigger: trigger + 1,
      scheduledAt,
      steps: result.stepBatch.stepCount,
      writes: writesThisHeartbeat,
      comments: commentsThisHeartbeat,
      finished: result.stepBatch.finished
    });
  }

  const completed = jobs.filter((item) => item.state === 'completed');
  assert.equal(completed.filter((item) => item.kind === 'post').length, 5);
  assert.equal(completed.filter((item) => item.kind === 'ordinary-comment').length, 30);
  assert.equal(completed.filter((item) => item.kind === 'notification-reply').length, 15);
  assert.equal(h.platform.writes.length, 50);
  assert.equal(totalHandlerWrites, 50);
  assert.equal(jobs.find((item) => item.id === 'post-six').state, 'held');
  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index];
    const write = publicWriteLog.find((item) => item.jobId === 'post-' + (index + 1));
    assert.ok(write, 'each scheduled original post must have a public write record');
    const latenessMs = Date.parse(write.at) - Date.parse(slot.scheduledAtUtc);
    assert.ok(latenessMs >= 0, 'scheduled posts must never be sent early');
    assert.ok(latenessMs <= 15 * 60_000, 'scheduled post ' + slot.name + ' must be picked up by the first following Cron wake');
  }
  assert.ok(maxPublicWritesPerHeartbeat <= 2, 'the free-plan Cron batch runs no more than two public work steps');
  assert.ok(maxCommentsPerHeartbeat <= 3, 'no heartbeat may send more than three public comments');
  assert.equal(getBudgetDecision(h.ledger, 'ordinaryComments').used, 30);
  assert.equal(getBudgetDecision(h.ledger, 'notificationReplies').used, 15);
  assert.equal(getBudgetDecision(h.ledger, 'commentReplyAttempts').used, 45);
  assert.ok(totalHandlerSteps <= 48 * 2);
  assert.equal(triggerSummaries.length, 48);
  assert.ok(checkedProfileCount >= 48, 'the public profile must be checked at least once for every logical heartbeat');
  assert.equal(h.events.filter((event) => event === 'profile-check').length >= 48, true);
});
