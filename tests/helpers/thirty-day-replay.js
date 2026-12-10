import { createJob } from '../../src/domain/jobs.js';
import { createDailyPostSlots } from '../../src/domain/post-slots.js';
import { getUtcInstantForLondonSlot } from '../../src/domain/time.js';
import { createHarness } from './heartbeat.js';
import { runHeartbeat } from '../../src/application/heartbeat-engine.js';

const HEARTBEATS_PER_UTC_DAY = 96;
const HEARTBEAT_INTERVAL_MS = 15 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

function dateAtUtcDay(startMilliseconds, dayIndex) {
  return new Date(startMilliseconds + dayIndex * DAY_MS).toISOString().slice(0, 10);
}

function makeJob({ id, key, priority, kind, reason, sourceId, text, scheduledAt }) {
  return createJob({
    id,
    idempotencyKey: key,
    priority,
    kind,
    reason,
    sourceId,
    payload: { text },
    createdAt: scheduledAt ?? '2026-03-01T00:00:00.000Z',
    scheduledAt
  });
}

function createWorkload(startUtc, days) {
  const startMilliseconds = Date.parse(startUtc);
  const jobs = [];
  const postSlotKeys = [];

  for (let dayIndex = 0; dayIndex < days; dayIndex += 1) {
    const utcDate = dateAtUtcDay(startMilliseconds, dayIndex);
    const slots = createDailyPostSlots(utcDate);

    for (const slot of slots) {
      postSlotKeys.push(slot.key);
      jobs.push(makeJob({
        id: `post-${slot.key}`,
        key: slot.key,
        priority: 1,
        kind: 'post',
        reason: slot.theme,
        sourceId: slot.key,
        text: `original post: ${slot.theme}`,
        scheduledAt: slot.scheduledAtUtc
      }));
    }

    const sixthSlot = getUtcInstantForLondonSlot(utcDate, 22, 0);
    if (!sixthSlot.ok) throw new Error(`cannot schedule sixth-post guard for ${utcDate}`);
    jobs.push(makeJob({
      id: `post-six-${utcDate}`,
      key: `post-six:${utcDate}`,
      priority: 1,
      kind: 'post',
      reason: 'sixth post guard',
      sourceId: `extra-slot:${utcDate}`,
      text: 'sixth post must be held',
      scheduledAt: sixthSlot.utcIso
    }));

    for (let index = 1; index <= 30; index += 1) {
      jobs.push(makeJob({
        id: `comment-${utcDate}-${index}`,
        key: `comment:${utcDate}:${index}`,
        priority: 2,
        kind: 'ordinary-comment',
        reason: 'community comment',
        sourceId: `thread:${utcDate}:${index}`,
        text: `thread-specific comment ${index}`,
        scheduledAt: `${utcDate}T00:00:00.000Z`
      }));
    }

    for (let index = 1; index <= 15; index += 1) {
      jobs.push(makeJob({
        id: `notification-${utcDate}-${index}`,
        key: `notification:${utcDate}:${index}`,
        priority: 3,
        kind: 'notification-reply',
        reason: 'mention reply',
        sourceId: `mention:${utcDate}:${index}`,
        text: `notification reply ${index}`,
        scheduledAt: `${utcDate}T00:00:00.000Z`
      }));
    }
  }

  return { jobs, postSlotKeys };
}

function makeNeonEstimate(heartbeatChecks) {
  const computeHours = 0.25 * (5 / 60) * heartbeatChecks;
  const functionCapacityHours = (5 / 60) * heartbeatChecks;
  const invocations = heartbeatChecks;

  return {
    isEstimate: true,
    computeHours,
    computeWorkingLimit: 75,
    computeWithin75PercentWorkingLimit: computeHours <= 75,
    functionCapacityHours,
    functionCapacityWorkingLimit: 300,
    functionsWithin75PercentWorkingLimit: functionCapacityHours <= 300,
    invocations,
    invocationWorkingLimit: 750_000,
    invocationsWithin75PercentWorkingLimit: invocations <= 750_000,
    note: 'Modelled at 0.25 CU and five minutes per heartbeat; not measured against a live Neon database.'
  };
}

export async function runThirtyDayReplay({ startUtc, days } = {}) {
  const startMilliseconds = Date.parse(startUtc);
  if (!Number.isFinite(startMilliseconds)) throw new TypeError('startUtc must be a valid date');
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    throw new TypeError('days must be an integer from 1 to 30');
  }
  if (new Date(startMilliseconds).toISOString() !== startUtc) {
    throw new TypeError('startUtc must be a canonical ISO timestamp');
  }

  const heartbeatChecks = days * HEARTBEATS_PER_UTC_DAY;
  const { jobs, postSlotKeys } = createWorkload(startUtc, days);
  const h = createHarness({
    now: startUtc,
    visibleIds: jobs.map((item) => item.id)
  });

  let previousWriteAt = null;
  let minimumWriteGapMs = Number.POSITIVE_INFINITY;
  let maxOrdinaryCommentsPerHeartbeat = 0;
  let maxPublicWritesPerHeartbeat = 0;

  for (let index = 0; index < heartbeatChecks; index += 1) {
    const nowMilliseconds = startMilliseconds + index * HEARTBEAT_INTERVAL_MS;
    const now = new Date(nowMilliseconds).toISOString();
    h.clock.set(now);
    h.heartbeatState.nextHeartbeatAt = new Date(
      nowMilliseconds + HEARTBEAT_INTERVAL_MS
    ).toISOString();
    h.heartbeatState.recoveryAlarm = h.heartbeatState.nextHeartbeatAt;

    const dueJobs = jobs.filter((job) => {
      if (!['queued', 'deferred'].includes(job.state)) return false;
      if (job.scheduledAt && Date.parse(job.scheduledAt) > nowMilliseconds) return false;
      if (job.nextAttemptAt && Date.parse(job.nextAttemptAt) > nowMilliseconds) return false;
      return true;
    });

    const result = await runHeartbeat({
      runId: `30-day-replay-${index + 1}`,
      leaseMs: 60_000,
      jobs: dueJobs,
      heartbeatState: h.heartbeatState
    }, h.ports);

    for (const updated of dueJobs) {
      const originalIndex = jobs.findIndex((job) => job.id === updated.id);
      if (originalIndex >= 0) jobs[originalIndex] = updated;
    }

    maxOrdinaryCommentsPerHeartbeat = Math.max(
      maxOrdinaryCommentsPerHeartbeat,
      result.ordinaryCommentsSent ?? 0
    );
    maxPublicWritesPerHeartbeat = Math.max(
      maxPublicWritesPerHeartbeat,
      result.publicWrites ?? 0
    );

    if (result.publicWrites > 0) {
      if (previousWriteAt !== null) {
        minimumWriteGapMs = Math.min(
          minimumWriteGapMs,
          nowMilliseconds - previousWriteAt
        );
      }
      previousWriteAt = nowMilliseconds;
    }
  }

  const completed = jobs.filter((job) => job.state === 'completed');
  const heldSixthPosts = jobs.filter((job) =>
    job.kind === 'post' &&
    job.id.startsWith('post-six-') &&
    job.state === 'held'
  ).length;
  const duplicateWrites = h.platform.writes.length -
    new Set(h.platform.writes.map((write) => write.id)).size;

  let daysWithExpectedResourceBudgets = 0;
  let dailyBudgetViolations = 0;
  for (const day of h.ledger.days.values()) {
    const ordinary = day.buckets.ordinaryComments.used;
    const notifications = day.buckets.notificationReplies.used;
    const total = day.buckets.commentReplyAttempts.used;
    if (ordinary === 30 && notifications === 15 && total === 45) {
      daysWithExpectedResourceBudgets += 1;
    } else {
      dailyBudgetViolations += 1;
    }
    if (ordinary > 30 || notifications > 15 || total > 45) {
      dailyBudgetViolations += 1;
    }
  }

  const postCounts = Object.values(h.heartbeatState.postCountByUtcDate ?? {});
  const daysWithFivePosts = postCounts.filter((count) => count === 5).length;
  const postCapViolations = postCounts.filter((count) => count > 5).length;

  const beforeDst = getUtcInstantForLondonSlot('2026-03-28', 9, 0);
  const afterDst = getUtcInstantForLondonSlot('2026-03-29', 9, 0);
  if (!beforeDst.ok || !afterDst.ok) throw new Error('DST slot conversion failed');

  const aiEstimate = {
    isEstimate: true,
    neuronsPerDay: 2_073,
    neuronsOverThirtyDays: 62_190,
    rustyWorkingLimit: 7_000,
    withinRustyWorkingLimit: 2_073 <= 7_000,
    accountWideGate: 'not-verified',
    note: 'Based on the earlier private Gemma planning estimate; no model inference was run in this replay and shared account usage is not included.'
  };

  return {
    heartbeatChecks,
    profileChecks: h.platform.profileChecks.length,
    posts: completed.filter((job) => job.kind === 'post' && !job.id.startsWith('post-six-')).length,
    ordinaryComments: completed.filter((job) => job.kind === 'ordinary-comment').length,
    notificationReplies: completed.filter((job) => job.kind === 'notification-reply').length,
    heldSixthPosts,
    totalPublicWrites: h.platform.writes.length,
    duplicateWrites,
    minimumWriteGapMs: Number.isFinite(minimumWriteGapMs) ? minimumWriteGapMs : 0,
    maxOrdinaryCommentsPerHeartbeat,
    maxPublicWritesPerHeartbeat,
    daysWithExpectedResourceBudgets,
    dailyBudgetViolations,
    daysWithFivePosts,
    postCapViolations,
    uniquePostSlotKeys: new Set(postSlotKeys).size,
    neonEstimate: makeNeonEstimate(heartbeatChecks),
    aiEstimate,
    springClockChange: {
      postSlotsBeforeUtc: beforeDst.utcIso,
      postSlotsAfterUtc: afterDst.utcIso
    }
  };
}
