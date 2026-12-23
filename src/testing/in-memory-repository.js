import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import {
  acquireHeartbeatLease,
  completeHeartbeat
} from '../domain/heartbeat.js';
import {
  COMMUNITY_ACTION_LIMITS,
  validateCommunityActionReservation,
  validateCommunityActionRelease,
  validateCommunityActionSettlement
} from '../domain/community-action-budget.js';
import { COMMENT_POLICY } from '../domain/comment-policy.js';
import { createPublicActionSubmissionReceipt } from '../domain/public-action-submission.js';
import {
  createResourceLedger,
  getBudgetDecision,
  reserveUsage,
  settleUsage
} from '../domain/resource-ledger.js';

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function requiredText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`${field} must be a non-empty string`);
  }
  return value.trim();
}

function positiveInteger(value, field, maximum = 1000) {
  if (!Number.isInteger(value) || value < 1 || value > maximum) {
    throw new TypeError(`${field} must be an integer from 1 to ${maximum}`);
  }
  return value;
}

function validIso(value, field) {
  const milliseconds = Date.parse(value);
  if (!Number.isFinite(milliseconds)) throw new TypeError(`${field} must be a valid date`);
  return new Date(milliseconds).toISOString();
}

function sameJobExceptId(left, right) {
  const a = { ...left, id: null };
  const b = { ...right, id: null };
  return isDeepStrictEqual(a, b);
}

function sortByPriorityAndTime(left, right) {
  const priority = left.priority - right.priority;
  if (priority !== 0) return priority;

  const leftTime = Date.parse(left.scheduledAt ?? left.createdAt);
  const rightTime = Date.parse(right.scheduledAt ?? right.createdAt);
  if (leftTime !== rightTime) return leftTime - rightTime;
  return left.id.localeCompare(right.id);
}

export function createInMemoryRepository({ clock, limits } = {}) {
  if (!clock || typeof clock.now !== 'function') {
    throw new TypeError('clock.now is required');
  }
  if (!limits || typeof limits !== 'object') {
    throw new TypeError('validated resource limits are required');
  }

  const jobs = new Map();
  const jobIdsByIdempotencyKey = new Map();
  const intents = new Map();
  const intentIdsByKey = new Map();
  const outcomes = new Map();
  const publicSubmissions = new Map();
  const outcomeHistory = new Map();
  const postSlots = new Map();
  const notifications = new Map();
  let notificationDraftPacing = null;
  const ideaUses = new Map();
  const ideaUseIdsByCardId = new Map();
  const ideaUseIdsByPostSlot = new Map();
  const ideaPerformanceByPostId = new Map();
  const postDrafts = new Map();
  const postDraftIdsBySlot = new Map();
  const communityActionReservations = new Map();
  const aiQuotaLocks = new Map();
  const heartbeatState = {
    activeRun: null,
    recoveryAlarm: null,
    nextHeartbeatAt: null,
    lastRun: null
  };
  const ledger = createResourceLedger(limits, { clock });

  async function saveJob(job) {
    if (!job || typeof job !== 'object') throw new TypeError('job is required');
    const id = requiredText(job.id, 'job.id');
    const key = requiredText(job.idempotencyKey, 'job.idempotencyKey');

    const byId = jobs.get(id);
    if (byId) {
      if (!isDeepStrictEqual(byId, job)) throw new Error('job ID conflict');
      return clone(byId);
    }

    const existingId = jobIdsByIdempotencyKey.get(key);
    if (existingId) {
      const existing = jobs.get(existingId);
      if (!sameJobExceptId(existing, job)) throw new Error('job idempotency conflict');
      return clone(existing);
    }

    jobs.set(id, clone(job));
    jobIdsByIdempotencyKey.set(key, id);
    return clone(job);
  }

  async function savePublicActionIntent(intent, jobId, attemptNumber) {
    const id = requiredText(intent?.id, 'intent.id');
    const key = requiredText(intent?.idempotencyKey, 'intent.idempotencyKey');
    const ownerJobId = requiredText(jobId, 'jobId');
    positiveInteger(attemptNumber, 'attemptNumber');

    if (!jobs.has(ownerJobId)) throw new Error('public action intent job does not exist');

    const existing = intents.get(id);
    if (existing) {
      if (
        existing.jobId === ownerJobId &&
        existing.attemptNumber === attemptNumber &&
        isDeepStrictEqual(existing.intent, intent)
      ) {
        return clone(existing);
      }
      throw new Error('public action intent ID conflict');
    }

    const existingId = intentIdsByKey.get(key);
    if (existingId) {
      const previous = intents.get(existingId);
      if (
        previous.jobId === ownerJobId &&
        previous.attemptNumber === attemptNumber &&
        isDeepStrictEqual(previous.intent, intent)
      ) {
        return clone(previous);
      }
      throw new Error('public action intent idempotency conflict');
    }

    const previousAttempts = [...intents.values()]
      .filter((record) => record.jobId === ownerJobId)
      .sort((a, b) => a.attemptNumber - b.attemptNumber);

    for (const previous of previousAttempts) {
      if (previous.attemptNumber >= attemptNumber) continue;
      const outcome = outcomes.get(previous.intent.id);
      const canRetry = outcome?.resolution?.state === 'not-visible' &&
        outcome.resolution.retryable === true;
      if (!canRetry) {
        throw new Error('previous public action outcome is unresolved or not retryable');
      }
    }

    const record = {
      intent: clone(intent),
      jobId: ownerJobId,
      attemptNumber,
      savedAt: validIso(clock.now(), 'clock.now()')
    };
    intents.set(id, record);
    intentIdsByKey.set(key, id);
    return clone(record);
  }

  async function savePublicActionPreparation(actionId, preparedAt, usageReservationId = null) {
    const id = requiredText(actionId, 'actionId');
    const at = validIso(preparedAt, 'preparedAt');
    const reservationId = usageReservationId === null ? null : requiredText(usageReservationId, 'usageReservationId');
    const intentRecord = intents.get(id);
    if (!intentRecord?.intent || intentRecord.intent.id !== id) return { status: 'not-found', submission: null };
    const job = jobs.get(intentRecord.jobId);
    if (!job) return { status: 'not-found', submission: null };
    if (job.kind !== intentRecord.intent.kind) return { status: 'kind-mismatch', submission: null };
    if (job.state !== 'running') return { status: 'job-not-running', submission: null };
    const expectedBucket = job.kind === 'ordinary-comment' ? 'ordinaryComments'
      : job.kind === 'notification-reply' ? 'notificationReplies' : null;
    if ((expectedBucket !== null) !== (reservationId !== null)) {
      return { status: 'reservation-mismatch', submission: null };
    }
    if (reservationId) {
      const reservation = ledger.reservations.get(reservationId);
      if (!reservation || reservation.jobId !== job.id || reservation.bucket !== expectedBucket ||
          reservation.status !== 'pending') {
        return { status: 'reservation-not-pending', submission: null };
      }
    }
    const existing = publicSubmissions.get(id);
    if (existing) {
      if (existing.jobId !== intentRecord.jobId ||
          existing.idempotencyKey !== intentRecord.intent.idempotencyKey ||
          existing.actionId !== id || (existing.usageReservationId ?? null) !== reservationId) {
        return { status: 'conflict', submission: null };
      }
      return {
        status: existing.state === 'prepared' ? 'already-prepared' :
          existing.state === 'receipt-saved' ? 'receipt-saved' :
            existing.state === 'readback-saved' ? 'readback-saved' : 'already-started',
        submission: clone(existing)
      };
    }
    const record = {
      actionId: id,
      jobId: intentRecord.jobId,
      idempotencyKey: intentRecord.intent.idempotencyKey,
      state: 'prepared',
      preparedAt: at,
      startedAt: null,
      receipt: null,
      receiptSavedAt: null,
      usageReservationId: reservationId,
      resolutionState: null,
      completedAt: null
    };
    publicSubmissions.set(id, record);
    return { status: 'prepared', submission: clone(record) };
  }

  async function beginPublicActionSubmission(actionId, startedAt, usageReservationId = null) {
    const id = requiredText(actionId, 'actionId');
    const at = validIso(startedAt, 'startedAt');
    const reservationId = usageReservationId === null ? null : requiredText(usageReservationId, 'usageReservationId');
    const intentRecord = intents.get(id);
    if (!intentRecord?.intent || intentRecord.intent.id !== id) {
      return { status: 'not-found', submission: null };
    }
    const job = jobs.get(intentRecord.jobId);
    if (!job) return { status: 'not-found', submission: null };
    const existing = publicSubmissions.get(id);
    if (existing) {
      if (existing.jobId !== intentRecord.jobId ||
          existing.idempotencyKey !== intentRecord.intent.idempotencyKey ||
          existing.actionId !== id ||
          (reservationId && existing.usageReservationId && existing.usageReservationId !== reservationId)) {
        return { status: 'conflict', submission: null };
      }
      if (existing.state === 'prepared') {
        if ((existing.usageReservationId ?? null) !== reservationId) {
          return { status: 'conflict', submission: clone(existing) };
        }
        if (job.kind !== intentRecord.intent.kind) return { status: 'kind-mismatch', submission: clone(existing) };
        if (outcomes.has(id)) return { status: 'outcome-exists', submission: clone(existing) };
        if (job.state !== 'running') return { status: 'job-not-running', submission: clone(existing) };
        if (reservationId) {
          const reservation = ledger.reservations.get(reservationId);
          const expectedBucket = job.kind === 'ordinary-comment' ? 'ordinaryComments'
            : job.kind === 'notification-reply' ? 'notificationReplies' : null;
          if (!reservation || reservation.jobId !== job.id ||
              reservation.bucket !== expectedBucket || reservation.status !== 'pending') {
            return { status: 'reservation-not-pending', submission: clone(existing) };
          }
        }
        const started = { ...existing, state: 'started', startedAt: at };
        publicSubmissions.set(id, started);
        return { status: 'started', submission: clone(started) };
      }
      return {
        status: existing.state === 'receipt-saved' ? 'receipt-saved' :
          existing.state === 'readback-saved' ? 'readback-saved' : 'already-started',
        submission: clone(existing)
      };
    }
    const previousOutcome = outcomes.get(id);
    if (previousOutcome && previousOutcome.resolution?.state !== 'uncertain') {
      return { status: 'outcome-exists', submission: null };
    }
    const state = previousOutcome ? 'receipt-saved' : 'started';
    if (!previousOutcome && job.state !== 'running') {
      return { status: 'job-not-running', submission: null };
    }
    const receipt = previousOutcome
      ? createPublicActionSubmissionReceipt({
          transportOutcome: previousOutcome.transportOutcome,
          submissionResult: previousOutcome.submissionEvidence
        })
      : null;
    const record = {
      actionId: id,
      jobId: intentRecord.jobId,
      idempotencyKey: intentRecord.intent.idempotencyKey,
      state,
      startedAt: previousOutcome?.submissionEvidence?.submittedAt ?? at,
      receipt,
      receiptSavedAt: previousOutcome?.recordedAt ?? null,
      usageReservationId: previousOutcome?.submissionEvidence?.usageReservationId ?? reservationId,
      resolutionState: null,
      completedAt: null
    };
    publicSubmissions.set(id, record);
    return { status: state === 'receipt-saved' ? 'receipt-saved' : 'started', submission: clone(record) };
  }

  async function savePublicActionSubmissionReceipt(actionId, receiptInput, receivedAt) {
    const id = requiredText(actionId, 'actionId');
    const at = validIso(receivedAt, 'receivedAt');
    const receipt = createPublicActionSubmissionReceipt(receiptInput);
    const current = publicSubmissions.get(id);
    if (!current) return false;
    if (current.state === 'receipt-saved' || current.state === 'readback-saved') {
      return isDeepStrictEqual(current.receipt, receipt);
    }
    if (current.state !== 'started') return false;
    publicSubmissions.set(id, { ...current, state: 'receipt-saved', receipt, receiptSavedAt: at });
    return true;
  }

  async function completePublicActionSubmissionReadback(actionId, resolution, completedAt) {
    const id = requiredText(actionId, 'actionId');
    const at = validIso(completedAt, 'completedAt');
    if (!resolution || typeof resolution !== 'object' ||
        !['visible', 'not-visible', 'uncertain'].includes(resolution.state)) {
      throw new TypeError('public action readback completion requires a valid resolution');
    }
    const current = publicSubmissions.get(id);
    if (!current) return { status: 'not-found' };
    if (resolution.state === 'uncertain') return { status: 'pending', submission: clone(current) };
    if (current.state === 'readback-saved') {
      return current.resolutionState === resolution.state
        ? { status: 'already-completed', submission: clone(current) }
        : { status: 'conflict', submission: clone(current) };
    }
    if (!['prepared', 'started', 'receipt-saved'].includes(current.state)) {
      return { status: 'conflict', submission: clone(current) };
    }
    const outcome = outcomes.get(id);
    if (!outcome || outcome.resolution?.state !== resolution.state) {
      return { status: 'outcome-not-confirmed', submission: clone(current) };
    }
    const next = {
      ...current,
      state: 'readback-saved',
      resolutionState: resolution.state,
      completedAt: at
    };
    publicSubmissions.set(id, next);
    return { status: 'completed', submission: clone(next) };
  }

  async function listPendingPublicActionSubmissions(limit = 9, at = clock.now()) {
    const bounded = positiveInteger(limit, 'limit', 50);
    const dueAt = Date.parse(validIso(at, 'now'));
    const supportedKinds = new Set(['post', 'ordinary-comment', 'notification-reply', 'thread-participation']);
    return [...publicSubmissions.values()]
      .filter(submission => ['prepared', 'started', 'receipt-saved'].includes(submission.state))
      .sort((a, b) => Date.parse(a.preparedAt ?? a.startedAt) - Date.parse(b.preparedAt ?? b.startedAt) ||
        a.actionId.localeCompare(b.actionId))
      .map(submission => ({
        submission: clone(submission),
        intent: clone(intents.get(submission.actionId)?.intent ?? null),
        job: clone(jobs.get(submission.jobId) ?? null),
        outcome: clone(outcomes.get(submission.actionId) ?? null)
      }))
      .filter(item => {
        if (!item.intent || !item.job || !supportedKinds.has(item.job.kind)) return false;
        const runnable = ['running', 'deferred'].includes(item.job.state) &&
          (!item.job.nextAttemptAt || Date.parse(item.job.nextAttemptAt) <= dueAt);
        const terminalOutcomeNeedsMarkerCleanup = ['completed', 'held', 'failed'].includes(item.job.state) &&
          ['visible', 'not-visible'].includes(item.outcome?.resolution?.state);
        return runnable || terminalOutcomeNeedsMarkerCleanup;
      })
      .slice(0, bounded);
  }

  async function recordPublicOutcome(actionId, outcome) {
    const id = requiredText(actionId, 'actionId');
    if (!intents.has(id)) throw new Error('public action intent must exist before outcome');
    if (!outcome || typeof outcome !== 'object') throw new TypeError('outcome is required');

    const existing = outcomes.get(id);
    if (existing) {
      if (isDeepStrictEqual(existing, outcome)) return clone(existing);
      const previousState = existing.resolution?.state ?? existing.state;
      const nextState = outcome.resolution?.state ?? outcome.state;
      if (previousState === 'uncertain' && ['visible', 'not-visible'].includes(nextState)) {
        outcomes.set(id, clone(outcome));
        outcomeHistory.get(id).push(clone(outcome));
        return clone(outcome);
      }
      throw new Error('public action outcome conflict');
    }

    outcomes.set(id, clone(outcome));
    outcomeHistory.set(id, [clone(outcome)]);
    return clone(outcome);
  }

  async function upsertPostSlot(slot) {
    const key = requiredText(slot?.key, 'postSlot.key');
    const localDate = requiredText(slot?.localDate, 'postSlot.localDate');
    validIso(slot.scheduledAtUtc, 'postSlot.scheduledAtUtc');

    const existing = postSlots.get(key);
    if (existing) {
      if (isDeepStrictEqual(existing, slot)) return clone(existing);
      throw new Error('post slot key conflict');
    }

    postSlots.set(key, clone(slot));
    return clone(slot);
  }

  async function updatePostSlot(slot) {
    const key = requiredText(slot?.key, 'postSlot.key');
    const existing = postSlots.get(key);
    if (!existing) return false;
    if (existing.localDate !== slot.localDate || existing.scheduledAtUtc !== slot.scheduledAtUtc) {
      throw new Error('post slot identity conflict');
    }
    postSlots.set(key, clone(slot));
    return true;
  }

  async function saveNotification(notification) {
    const id = requiredText(notification?.id, 'notification.id');
    const receivedAt = validIso(notification.receivedAt, 'notification.receivedAt');
    const value = { ...clone(notification), id, receivedAt, acknowledgedAt: null, replyJobId: null };
    const existing = notifications.get(id);
    if (existing) {
      const comparableExisting = { ...existing, acknowledgedAt: null, replyJobId: null };
      if (isDeepStrictEqual(comparableExisting, value)) return clone(existing);
      throw new Error('notification ID conflict');
    }
    notifications.set(id, value);
    return clone(value);
  }

  async function acknowledgeNotification(notificationId, replyJobId, now) {
    const id = requiredText(notificationId, 'notificationId');
    const replyId = requiredText(replyJobId, 'replyJobId');
    const at = validIso(now, 'now');
    const notification = notifications.get(id);
    if (!notification) throw new Error('notification not found');

    if (notification.acknowledgedAt) {
      if (notification.replyJobId === replyId) return clone(notification);
      throw new Error('notification already acknowledged by a different reply');
    }

    const replyJob = jobs.get(replyId);
    if (!replyJob || replyJob.kind !== 'notification-reply') {
      throw new Error('notification reply job must be saved before acknowledgement');
    }

    notification.acknowledgedAt = at;
    notification.replyJobId = replyId;
    return clone(notification);
  }


  async function saveIdeaUse(ideaUse) {
    const id = requiredText(ideaUse?.id, 'ideaUse.id');
    const cardId = requiredText(ideaUse?.cardId, 'ideaUse.cardId');
    const postSlotKey = requiredText(ideaUse?.postSlotKey, 'ideaUse.postSlotKey');
    const theme = requiredText(ideaUse?.theme, 'ideaUse.theme');
    const selectedAt = validIso(ideaUse?.selectedAt, 'ideaUse.selectedAt');
    if (!ideaUse.creativeFingerprint || typeof ideaUse.creativeFingerprint !== 'object') {
      throw new TypeError('ideaUse.creativeFingerprint must be an object');
    }
    if (ideaUse.status !== 'reserved') throw new TypeError('new idea use must have reserved status');

    const value = { ...clone(ideaUse), id, cardId, postSlotKey, theme, selectedAt, status: 'reserved' };
    const existingById = ideaUses.get(id);
    if (existingById) {
      if (isDeepStrictEqual(existingById, value)) return clone(existingById);
      throw new Error('idea use ID conflict');
    }
    if (ideaUseIdsByCardId.has(cardId)) throw new Error('idea card already used');
    if (ideaUseIdsByPostSlot.has(postSlotKey)) throw new Error('post slot already reserved');

    ideaUses.set(id, value);
    ideaUseIdsByCardId.set(cardId, id);
    ideaUseIdsByPostSlot.set(postSlotKey, id);
    return clone(value);
  }

  async function listIdeaHistory(limit) {
    const boundedLimit = positiveInteger(limit, 'limit', 5000);
    return [...ideaUses.values()]
      .sort((a, b) => b.selectedAt.localeCompare(a.selectedAt) || b.id.localeCompare(a.id))
      .slice(0, boundedLimit)
      .map(clone);
  }

  async function savePostDraft(draft) {
    const draftId = requiredText(draft?.draftId, 'draft.draftId');
    const cardId = requiredText(draft?.cardId, 'draft.cardId');
    const postSlotKey = requiredText(draft?.postSlotKey, 'draft.postSlotKey');
    const createdAt = validIso(draft?.createdAt, 'draft.createdAt');
    const text = requiredText(draft?.text, 'draft.text');
    const contentHash = requiredText(draft?.contentHash, 'draft.contentHash');
    const expectedContentHash = createHash('sha256').update(text).digest('hex');
    if (contentHash !== expectedContentHash) throw new Error('draft content hash does not match saved text');
    for (const field of ['openingKey', 'structureKey', 'mechanismKey', 'premiseKey']) {
      requiredText(draft?.[field], `draft.${field}`);
    }
    if (draft.status !== 'ready') throw new TypeError('only a ready draft can be saved');
    if (draft.claimType !== 'satire_or_opinion') throw new TypeError('draft claim type must be satire or opinion');

    const existingId = postDraftIdsBySlot.get(postSlotKey);
    if (existingId) {
      const existing = postDrafts.get(existingId);
      if (existing.cardId !== cardId || existing.text !== text) throw new Error('post slot already has a different saved draft');
      return clone(existing);
    }
    if (postDrafts.has(draftId)) throw new Error('post draft ID already exists');
    const value = { ...clone(draft), draftId, cardId, postSlotKey, createdAt, text, contentHash, status: 'ready' };
    postDrafts.set(draftId, value);
    postDraftIdsBySlot.set(postSlotKey, draftId);
    return clone(value);
  }

  async function getPostDraftBySlot(postSlotKey) {
    const slot = requiredText(postSlotKey, 'postSlotKey');
    const draftId = postDraftIdsBySlot.get(slot);
    return draftId ? clone(postDrafts.get(draftId)) : null;
  }

  async function listPostDraftHistory(limit) {
    const boundedLimit = positiveInteger(limit, 'limit', 5000);
    return [...postDrafts.values()]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.draftId.localeCompare(b.draftId))
      .slice(-boundedLimit)
      .map(clone);
  }

  async function recordIdeaPerformance(performance) {
    const cardId = requiredText(performance?.cardId, 'performance.cardId');
    const postId = requiredText(performance?.postId, 'performance.postId');
    const observedAt = validIso(performance?.observedAt, 'performance.observedAt');
    if (performance.outcome !== 'published_and_verified') {
      throw new Error('idea performance requires an independently verified public post');
    }
    const metrics = performance.metrics ?? {};
    if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) throw new TypeError('performance.metrics must be an object');
    const cleanMetrics = {};
    for (const key of ['impressions', 'likes', 'comments', 'replies']) {
      if (metrics[key] === undefined || metrics[key] === null) continue;
      if (!Number.isFinite(metrics[key]) || metrics[key] < 0) throw new RangeError('performance metrics must be non-negative numbers');
      cleanMetrics[key] = metrics[key];
    }

    const existingPost = ideaPerformanceByPostId.get(postId);
    if (existingPost) {
      if (existingPost.cardId !== cardId) throw new Error('public post ID already recorded');
      if (Date.parse(observedAt) < Date.parse(existingPost.observedAt)) throw new Error('stale idea performance update');
      const useId = ideaUseIdsByCardId.get(cardId);
      const use = ideaUses.get(useId);
      const mergedMetrics = { ...existingPost.metrics, ...cleanMetrics };
      const updatedRecord = { cardId, postId, observedAt, outcome: 'published_and_verified', metrics: mergedMetrics };
      if (isDeepStrictEqual(existingPost, updatedRecord)) return clone(use);
      const updatedUse = {
        ...use,
        observedAt,
        performance: { outcome: 'published_and_verified', metrics: mergedMetrics },
      };
      ideaUses.set(useId, updatedUse);
      ideaPerformanceByPostId.set(postId, updatedRecord);
      return clone(updatedUse);
    }

    const useId = ideaUseIdsByCardId.get(cardId);
    if (!useId) throw new Error('performance cannot be saved without a reserved idea');
    const use = ideaUses.get(useId);
    if (use.status !== 'reserved') throw new Error('idea already has a recorded outcome');
    const record = { cardId, postId, observedAt, outcome: 'published_and_verified', metrics: cleanMetrics };
    const updated = { ...use, status: 'published_and_verified', postId, observedAt, performance: { outcome: record.outcome, metrics: cleanMetrics } };
    ideaUses.set(useId, updated);
    ideaPerformanceByPostId.set(postId, record);
    return clone(updated);
  }

  return {
    saveJob,
    async updateJob(job) {
      if (!job || typeof job !== 'object') throw new TypeError('job is required');
      const id = requiredText(job.id, 'job.id');
      const key = requiredText(job.idempotencyKey, 'job.idempotencyKey');
      const existing = jobs.get(id);
      if (existing && existing.idempotencyKey !== key) throw new Error('job idempotency conflict');
      jobs.set(id, clone(job));
      return true;
    },
    getJob(jobId) {
      return clone(jobs.get(jobId) ?? null);
    },
    async listOpenJobs(limit = 500) {
      const boundedLimit = positiveInteger(limit, 'limit', 2000);
      return [...jobs.values()]
        .filter(job => ['queued', 'deferred', 'running', 'held'].includes(job.state))
        .sort(sortByPriorityAndTime)
        .slice(0, boundedLimit)
        .map(clone);
    },
    async listDueJobs(now, limit) {
      const at = Date.parse(validIso(now, 'now'));
      const boundedLimit = positiveInteger(limit, 'limit', 500);
      return [...jobs.values()]
        .filter((job) => ['queued', 'deferred'].includes(job.state) ||
          (job.state === 'running' && [...publicSubmissions.values()].some(submission =>
            submission.jobId === job.id && ['prepared', 'started', 'receipt-saved'].includes(submission.state))) ||
          (job.state === 'running' && ['post', 'ordinary-comment', 'notification-reply'].includes(job.kind) &&
            [...intents.values()].some(record => record.jobId === job.id) &&
            ![...publicSubmissions.values()].some(submission => submission.jobId === job.id)))
        .filter((job) => !job.scheduledAt || Date.parse(job.scheduledAt) <= at)
        .filter((job) => !job.nextAttemptAt || Date.parse(job.nextAttemptAt) <= at)
        .sort(sortByPriorityAndTime)
        .slice(0, boundedLimit)
        .map(clone);
    },
    async listOutstandingJobs(limit = 500) {
      const boundedLimit = positiveInteger(limit, 'limit', 2000);
      return [...jobs.values()]
        .filter((job) => ['queued', 'deferred', 'running', 'held'].includes(job.state))
        .sort(sortByPriorityAndTime)
        .slice(0, boundedLimit)
        .map(clone);
    },
    savePublicActionIntent,
    recordPublicOutcome,
    getPublicActionIntent(actionId) {
      return clone(intents.get(actionId)?.intent ?? null);
    },
    getPublicOutcome(actionId) {
      return clone(outcomes.get(actionId) ?? null);
    },
    getPublicOutcomeHistory(actionId) {
      return clone(outcomeHistory.get(actionId) ?? []);
    },
    savePublicActionPreparation,
    beginPublicActionSubmission,
    savePublicActionSubmissionReceipt,
    completePublicActionSubmissionReadback,
    getPublicActionSubmission(actionId) {
      return clone(publicSubmissions.get(actionId) ?? null);
    },
    async getSubmittedPostAttemptCountForUtcDate(utcDate) {
      const day = requiredText(utcDate, 'utcDate');
      const dayMs = Date.parse(day + 'T00:00:00.000Z');
      if (!Number.isFinite(dayMs) || new Date(dayMs).toISOString().slice(0, 10) !== day) {
        throw new TypeError('utcDate must be a real calendar date');
      }
      const nextUtcDate = new Date(dayMs + 86_400_000).toISOString().slice(0, 10);
      const submitted = [...publicSubmissions.values()].filter(submission =>
        ['started', 'receipt-saved', 'readback-saved'].includes(submission.state) &&
        intents.get(submission.actionId)?.intent?.kind === 'post'
      );
      let count = 0;
      let nextUtcDateCount = 0;
      let invalidStartedAtCount = 0;
      for (const submission of submitted) {
        const startedAt = submission.startedAt;
        const startedAtMs = Date.parse(startedAt ?? '');
        const canonical = typeof startedAt === 'string' && Number.isFinite(startedAtMs) &&
          new Date(startedAtMs).toISOString() === startedAt;
        if (!canonical) {
          invalidStartedAtCount += 1;
          continue;
        }
        const startedDate = startedAt.slice(0, 10);
        if (startedDate === day) count += 1;
        if (startedDate === nextUtcDate) nextUtcDateCount += 1;
      }
      if (invalidStartedAtCount > 0) {
        return {
          status: 'unavailable', count: null, submittedCount: submitted.length,
          invalidStartedAtCount, reason: 'submitted-post-started-at-invalid'
        };
      }
      return {
        status: 'available', count, submittedCount: submitted.length,
        invalidStartedAtCount: 0, nextUtcDate, nextUtcDateCount
      };
    },
    listPendingPublicActionSubmissions,
    async acquireHeartbeatLease(runId, now, leaseMs) {
      return clone(acquireHeartbeatLease(heartbeatState, runId, now, leaseMs));
    },
    async completeHeartbeat(runId, now, outcome, nextHeartbeatAt) {
      if (nextHeartbeatAt) heartbeatState.nextHeartbeatAt = validIso(nextHeartbeatAt, 'nextHeartbeatAt');
      return clone(completeHeartbeat(heartbeatState, runId, outcome, now));
    },
    async reserveUsage(bucket, estimate, jobId, now) {
      const at = validIso(now, 'now');
      const day = at.slice(0, 10);
      const committedCommunity = [...communityActionReservations.values()]
        .filter(record => record.dayUtc === day && record.bucket === 'ordinary_comment' &&
          ['pending', 'uncertain', 'settled'].includes(record.status))
        .reduce((total, record) => total + record.amount, 0);
      if (['ordinaryComments', 'notificationReplies'].includes(bucket) &&
          Object.hasOwn(ledger.limits, 'commentReplyAttempts')) {
        const parent = getBudgetDecision(ledger, 'commentReplyAttempts', at);
        if (parent.committed + committedCommunity + estimate > COMMENT_POLICY.PER_DAY) {
          return { ok: false, reason: 'exhausted' };
        }
        if (bucket === 'ordinaryComments' && Object.hasOwn(ledger.limits, 'ordinaryComments')) {
          const ordinary = getBudgetDecision(ledger, 'ordinaryComments', at);
          if (ordinary.committed + committedCommunity + estimate > COMMENT_POLICY.ORDINARY_AND_JOINED_PER_DAY) {
            return { ok: false, reason: 'exhausted' };
          }
        }
      }
      return clone(reserveUsage(ledger, bucket, estimate, jobId, at));
    },
    async getPendingUsageReservationForJob(jobId, bucketName) {
      const owner = requiredText(jobId, 'jobId');
      const bucket = requiredText(bucketName, 'bucket');
      // A public action can outlive its UTC day; preserve the original charge.
      const matches = [...ledger.reservations.values()]
        .filter(record => record.jobId === owner && record.bucket === bucket &&
          ['pending', 'unknown'].includes(record.status))
        .sort((a, b) => b.id.localeCompare(a.id))
        .slice(0, 2);
      if (matches.length > 1) return { status: 'ambiguous', reservation: null };
      if (!matches.length) return { status: 'not-found', reservation: null };
      return { status: 'found', reservation: clone(matches[0]) };
    },
    async settleUsage(reservationId, actual) {
      return clone(settleUsage(ledger, reservationId, actual));
    },
    async getBudgetSnapshot(bucket, now) {
      const at = validIso(now, 'now');
      const snapshot = getBudgetDecision(ledger, bucket, at);
      if (['ordinaryComments', 'commentReplyAttempts'].includes(bucket)) {
        const day = at.slice(0, 10);
        const communityUsed = [...communityActionReservations.values()]
          .filter(record => record.dayUtc === day && record.bucket === 'ordinary_comment' &&
            ['pending', 'uncertain', 'settled'].includes(record.status))
          .reduce((total, record) => total + record.amount, 0);
        const committed = snapshot.committed + communityUsed;
        const workingLimit = snapshot.workingLimit ?? snapshot.dailyLimit;
        return {
          ...snapshot,
          committed,
          remaining: workingLimit === null ? null : Math.max(0, workingLimit - committed),
          status: workingLimit !== null && committed >= workingLimit ? 'exhausted' : snapshot.status,
          reason: workingLimit !== null && committed >= workingLimit ? 'working-limit-reached' : snapshot.reason
        };
      }
      return clone(snapshot);
    },
    async getCommunityActionReservation(idempotencyKey) {
      const key = requiredText(idempotencyKey, 'idempotencyKey');
      return clone(communityActionReservations.get(key) ?? null);
    },
    async reserveCommunityAction(input) {
      const request = validateCommunityActionReservation(input);
      const existing = communityActionReservations.get(request.idempotencyKey);
      if (existing) {
        if (existing.actionType !== request.actionType || existing.dayUtc !== request.dayUtc) {
          throw new Error('community action reservation idempotency conflict');
        }
        if (existing.status === 'released') throw new Error('released reservation requires a new attempt idempotency key');
        return { ok: true, reservation: clone(existing), reused: true };
      }
      const committed = [...communityActionReservations.values()]
        .filter(record => record.dayUtc === request.dayUtc && record.bucket === request.bucket &&
          ['pending', 'uncertain', 'settled'].includes(record.status))
        .reduce((total, record) => total + record.amount, 0);
      if (committed + request.amount > request.dailyLimit) {
        return { ok: false, reason: 'daily-limit-reached', bucket: request.bucket, dayUtc: request.dayUtc,
          limit: request.dailyLimit, committed, remaining: Math.max(0, request.dailyLimit - committed) };
      }
      if (request.bucket === 'ordinary_comment') {
        const communityCommitted = [...communityActionReservations.values()]
          .filter(record => record.dayUtc === request.dayUtc && record.bucket === 'ordinary_comment' &&
            ['pending', 'uncertain', 'settled'].includes(record.status))
          .reduce((total, record) => total + record.amount, 0);
        const ordinaryUsage = Object.hasOwn(ledger.limits, 'ordinaryComments')
          ? getBudgetDecision(ledger, 'ordinaryComments', request.createdAt).committed : 0;
        const totalUsage = Object.hasOwn(ledger.limits, 'commentReplyAttempts')
          ? getBudgetDecision(ledger, 'commentReplyAttempts', request.createdAt).committed : 0;
        if (ordinaryUsage + communityCommitted + request.amount > COMMENT_POLICY.ORDINARY_AND_JOINED_PER_DAY ||
            totalUsage + communityCommitted + request.amount > COMMENT_POLICY.PER_DAY) {
          return { ok: false, reason: 'daily-limit-reached', bucket: request.bucket,
            dayUtc: request.dayUtc, limit: COMMENT_POLICY.PER_DAY,
            committed: totalUsage + communityCommitted,
            remaining: Math.max(0, COMMENT_POLICY.PER_DAY - totalUsage - communityCommitted) };
        }
      }
      const reservation = { ...request, status: 'pending', updatedAt: request.createdAt, settledAt: null };
      communityActionReservations.set(request.idempotencyKey, reservation);
      return { ok: true, reservation: clone(reservation), reused: false };
    },
    async markCommunityActionUncertain(idempotencyKey, now) {
      const key = requiredText(idempotencyKey, 'idempotencyKey');
      const record = communityActionReservations.get(key);
      if (!record) throw new Error('community action reservation not found');
      const updatedAt = validIso(now ?? clock.now(), 'now');
      if (record.status === 'uncertain') return clone(record);
      if (record.status !== 'pending') throw new Error('only pending community action reservations can become uncertain');
      const updated = { ...record, status: 'uncertain', updatedAt };
      communityActionReservations.set(key, updated);
      return clone(updated);
    },
    async reconcileCommunityActionReservations({
      uncertainKeys = [], settledKeys = [], now, verifiedVisible = false
    } = {}) {
      if (!Array.isArray(uncertainKeys) || !Array.isArray(settledKeys)) {
        throw new TypeError('community action reservation key lists must be arrays');
      }
      const normalise = (values, field) => {
        const keys = values.map(value => requiredText(value, field));
        const unique = [...new Set(keys)];
        if (unique.length > 1_000) throw new RangeError(`${field} is limited to 1000 reservations`);
        return unique;
      };
      const uncertain = normalise(uncertainKeys, 'uncertainKeys');
      const settled = normalise(settledKeys, 'settledKeys');
      const settledSet = new Set(settled);
      if (uncertain.some(key => settledSet.has(key))) {
        throw new Error('community action reservation cannot be both uncertain and settled');
      }
      if (settled.length) validateCommunityActionSettlement(verifiedVisible);
      const allKeys = [...uncertain, ...settled];
      const records = new Map();
      for (const key of allKeys) {
        const record = communityActionReservations.get(key);
        if (!record) throw new Error('community action reservation not found');
        records.set(key, record);
      }
      for (const key of uncertain) {
        if (!['pending', 'uncertain'].includes(records.get(key).status)) {
          throw new Error('only pending community action reservations can become uncertain');
        }
      }
      for (const key of settled) {
        if (!['pending', 'uncertain', 'settled'].includes(records.get(key).status)) {
          throw new Error('community action reservation is not open');
        }
      }
      const updatedAt = validIso(now ?? clock.now(), 'now');
      for (const key of uncertain) {
        const record = records.get(key);
        if (record.status === 'pending') {
          communityActionReservations.set(key, { ...record, status: 'uncertain', updatedAt });
        }
      }
      for (const key of settled) {
        const record = records.get(key);
        if (record.status !== 'settled') {
          communityActionReservations.set(key, {
            ...record, status: 'settled', updatedAt, settledAt: updatedAt
          });
        }
      }
      return {
        uncertain: uncertain.map(key => clone(communityActionReservations.get(key))),
        settled: settled.map(key => clone(communityActionReservations.get(key)))
      };
    },
    async settleCommunityAction(idempotencyKey, { now, verifiedVisible } = {}) {
      validateCommunityActionSettlement(verifiedVisible);
      const key = requiredText(idempotencyKey, 'idempotencyKey');
      const record = communityActionReservations.get(key);
      if (!record) throw new Error('community action reservation not found');
      const settledAt = validIso(now ?? clock.now(), 'now');
      if (record.status === 'settled') return clone(record);
      if (!['pending', 'uncertain'].includes(record.status)) throw new Error('community action reservation is not open');
      const updated = { ...record, status: 'settled', updatedAt: settledAt, settledAt };
      communityActionReservations.set(key, updated);
      return clone(updated);
    },
    async releaseCommunityAction(idempotencyKey, { now, verifiedNotVisible } = {}) {
      validateCommunityActionRelease(verifiedNotVisible);
      const key = requiredText(idempotencyKey, 'idempotencyKey');
      const record = communityActionReservations.get(key);
      if (!record) throw new Error('community action reservation not found');
      const updatedAt = validIso(now ?? clock.now(), 'now');
      if (record.status === 'released') return clone(record);
      if (!['pending', 'uncertain'].includes(record.status)) throw new Error('community action reservation is not open');
      const updated = { ...record, status: 'released', updatedAt };
      communityActionReservations.set(key, updated);
      return clone(updated);
    },
    getAiQuotaLock(dayUtc) {
      const day = requiredText(dayUtc, 'dayUtc');
      return clone(aiQuotaLocks.get(day) ?? null);
    },
    async saveAiQuotaLock(lock) {
      if (!lock || typeof lock !== 'object') throw new TypeError('AI quota lock is required');
      const dayUtc = requiredText(lock.dayUtc, 'lock.dayUtc');
      const lockedAt = validIso(lock.lockedAt, 'lock.lockedAt');
      const resetAt = validIso(lock.resetAt, 'lock.resetAt');
      const dayStart = new Date(dayUtc + 'T00:00:00.000Z');
      const expectedResetAt = new Date(Date.UTC(dayStart.getUTCFullYear(), dayStart.getUTCMonth(), dayStart.getUTCDate() + 1)).toISOString();
      if (!Number.isFinite(dayStart.getTime()) || dayStart.toISOString().slice(0, 10) !== dayUtc ||
          lockedAt.slice(0, 10) !== dayUtc || resetAt !== expectedResetAt) {
        throw new TypeError('AI quota lock must reset at the next UTC midnight');
      }
      if (lock.reason !== 'cloudflare-daily-neuron-quota-exhausted') {
        throw new TypeError('AI quota lock reason is not recognised');
      }
      const existing = aiQuotaLocks.get(dayUtc);
      if (existing) return { saved: true, duplicate: true, lock: clone(existing) };
      const value = {
        dayUtc, lockedAt, resetAt, reason: lock.reason,
        model: typeof lock.model === 'string' ? lock.model.slice(0, 120) : null
      };
      aiQuotaLocks.set(dayUtc, value);
      return { saved: true, duplicate: false, lock: clone(value) };
    },
    async getCommunityActionBudgetSnapshot(now) {
      const milliseconds = Date.parse(now ?? clock.now());
      if (!Number.isFinite(milliseconds)) throw new TypeError('now must be a valid timestamp');
      const dayUtc = new Date(milliseconds).toISOString().slice(0, 10);
      const buckets = {};
      for (const bucket of Object.keys(COMMUNITY_ACTION_LIMITS)) {
        const records = [...communityActionReservations.values()].filter(record =>
          record.dayUtc === dayUtc && record.bucket === bucket);
        const sum = status => records.filter(record => record.status === status).reduce((total, record) => total + record.amount, 0);
        const used = sum('settled');
        const pending = sum('pending');
        const uncertain = sum('uncertain');
        const committed = used + pending + uncertain;
        const dailyLimit = COMMUNITY_ACTION_LIMITS[bucket];
        buckets[bucket] = { bucket, dayUtc, dailyLimit, used, pending, uncertain, committed, remaining: Math.max(0, dailyLimit - committed) };
      }
      return { dayUtc, buckets };
    },
    upsertPostSlot,
    updatePostSlot,
    async listPostSlots(localDate) {
      const date = requiredText(localDate, 'localDate');
      return [...postSlots.values()]
        .filter((slot) => slot.localDate === date)
        .sort((a, b) => a.scheduledAtUtc.localeCompare(b.scheduledAtUtc))
        .map(clone);
    },
    saveNotification,
    async getNotificationDraftPacing() {
      return clone(notificationDraftPacing);
    },
    async setNotificationDraftPacing(value) {
      const lastDraftAt = validIso(value?.lastDraftAt, 'lastDraftAt');
      const nextDraftAt = validIso(value?.nextDraftAt, 'nextDraftAt');
      if (Date.parse(nextDraftAt) <= Date.parse(lastDraftAt)) throw new TypeError('nextDraftAt must follow lastDraftAt');
      if (notificationDraftPacing && Date.parse(notificationDraftPacing.lastDraftAt) >= Date.parse(lastDraftAt)) {
        return { ...clone(notificationDraftPacing), reserved: false };
      }
      notificationDraftPacing = { lastDraftAt, nextDraftAt, updatedAt: validIso(clock.now(), 'clock.now') };
      return { ...clone(notificationDraftPacing), reserved: true };
    },
    async listPendingNotifications(limit) {
      const boundedLimit = positiveInteger(limit, 'limit', 500);
      return [...notifications.values()]
        .filter((notification) => notification.acknowledgedAt === null)
        .sort((a, b) => a.receivedAt.localeCompare(b.receivedAt) || a.id.localeCompare(b.id))
        .slice(0, boundedLimit)
        .map(clone);
    },
    acknowledgeNotification,
    saveIdeaUse,
    listIdeaHistory,
    recordIdeaPerformance,
    savePostDraft,
    getPostDraftBySlot,
    listPostDraftHistory,
    counts() {
      return {
        jobs: jobs.size,
        intents: intents.size,
        outcomes: outcomes.size,
        postSlots: postSlots.size,
        notifications: notifications.size,
        ideaUses: ideaUses.size,
        ideaPerformance: ideaPerformanceByPostId.size,
        postDrafts: postDrafts.size,
        communityActionReservations: communityActionReservations.size
      };
    }
  };
}
