import { COMMUNITY_ACTION_LIMITS } from '../domain/community-action-budget.js';

const MAX_SEEDED_RESERVATIONS = Object.values(COMMUNITY_ACTION_LIMITS)
  .reduce((total, limit) => total + limit, 0);

function validUtcDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function validIsoTimestamp(value, field) {
  const timestamp = Date.parse(value ?? '');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString() !== value) {
    throw new TypeError('invalid-community-seed-' + field);
  }
  return timestamp;
}

function validateReservation(record, dayUtc, seededAtMs) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new TypeError('invalid-community-seed-record');
  }
  const expected = record.actionType === 'follow-agent'
    ? { bucket: 'follow', actionType: 'follow-agent' }
    : record.actionType === 'thread-participation'
      ? { bucket: 'ordinary_comment', actionType: 'thread-participation' }
      : null;
  if (!expected || record.bucket !== expected.bucket || record.dayUtc !== dayUtc ||
      typeof record.idempotencyKey !== 'string' || !record.idempotencyKey.trim() ||
      record.idempotencyKey.length > 256 || record.amount !== 1 ||
      !['settled', 'pending', 'uncertain'].includes(record.status)) {
    throw new TypeError('invalid-community-seed-record');
  }
  const createdAtMs = validIsoTimestamp(record.createdAt, 'created-at');
  const updatedAtMs = validIsoTimestamp(record.updatedAt, 'updated-at');
  if (createdAtMs > seededAtMs || updatedAtMs > seededAtMs || createdAtMs > updatedAtMs ||
      new Date(createdAtMs).toISOString().slice(0, 10) !== dayUtc) {
    throw new TypeError('invalid-community-seed-record-time');
  }
  let settledAt = null;
  if (record.status === 'settled') {
    const settledAtMs = validIsoTimestamp(record.settledAt, 'settled-at');
    if (settledAtMs < createdAtMs || settledAtMs > seededAtMs || settledAtMs > updatedAtMs) {
      throw new TypeError('invalid-community-seed-settlement-time');
    }
    settledAt = record.settledAt;
  } else if (record.settledAt !== null && record.settledAt !== undefined) {
    throw new TypeError('unsettled-community-seed-has-settlement-time');
  }
  return Object.freeze({
    idempotencyKey: record.idempotencyKey,
    dayUtc,
    bucket: expected.bucket,
    actionType: expected.actionType,
    amount: 1,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    settledAt
  });
}

function validatePublicActionLifecycle(actionState, job, ownerProfile, expectedUsageReservationId = null) {
  if (!actionState) return { reason: 'reservation-public-action-state-not-found' };
  const intent = actionState.intent;
  const submission = actionState.submission;
  const outcome = actionState.outcome;
  const intentMatches = intent && intent.id === job.id &&
    intent.idempotencyKey === job.idempotencyKey &&
    intent.kind === job.kind && intent.sourceId === job.sourceId &&
    intent.workProfile === ownerProfile &&
    intent.state === 'intent-saved' &&
    typeof intent.createdAt === 'string' &&
    Number.isFinite(Date.parse(intent.createdAt)) &&
    new Date(Date.parse(intent.createdAt)).toISOString() === intent.createdAt;
  if (!intentMatches) return { reason: 'reservation-public-action-intent-mismatch' };
  const submissionStates = new Set(['prepared', 'started', 'receipt-saved', 'readback-saved']);
  const submissionCreatedAt = submission?.preparedAt ?? submission?.startedAt;
  const submissionRecordMatches = submission &&
    submission.actionId === intent.id && submission.jobId === job.id &&
    submission.idempotencyKey === intent.idempotencyKey &&
    submission.recordId === intent.id && submission.parentId === job.id &&
    submission.recordIdempotencyKey === intent.idempotencyKey &&
    (submission.usageReservationId ?? null) === expectedUsageReservationId &&
    submission.recordState === submission.state &&
    submissionStates.has(submission.state) &&
    typeof submissionCreatedAt === 'string' &&
    Number.isFinite(Date.parse(submissionCreatedAt)) &&
    new Date(Date.parse(submissionCreatedAt)).toISOString() === submissionCreatedAt &&
    submission.recordCreatedAt === submissionCreatedAt &&
    typeof submission.recordUpdatedAt === 'string' &&
    Number.isFinite(Date.parse(submission.recordUpdatedAt)) &&
    Date.parse(submission.recordUpdatedAt) >= Date.parse(submission.recordCreatedAt) &&
    (submission.state === 'prepared'
      ? submission.startedAt === null && submission.receipt === null
      : typeof submission.startedAt === 'string' &&
        Number.isFinite(Date.parse(submission.startedAt)) &&
        Date.parse(submission.startedAt) >= Date.parse(submission.recordCreatedAt)) &&
    (['receipt-saved', 'readback-saved'].includes(submission.state)
      ? submission.receipt && typeof submission.receipt === 'object' &&
        ['accepted', 'not-sent', 'rejected', 'timeout', 'disabled', 'unknown-before-recovery']
          .includes(submission.receipt.transportOutcome) &&
        typeof submission.receiptSavedAt === 'string' &&
        Number.isFinite(Date.parse(submission.receiptSavedAt))
      : submission.receipt === null) &&
    (submission.state === 'readback-saved'
      ? ['visible', 'not-visible'].includes(submission.resolutionState) &&
        typeof submission.completedAt === 'string' &&
        Number.isFinite(Date.parse(submission.completedAt))
      : submission.resolutionState === null && submission.completedAt === null);
  if (!submissionRecordMatches) {
    return { reason: 'reservation-public-action-submission-missing-or-invalid' };
  }
  const outcomeHistory = actionState.outcomeHistory;
  const allowedTransports = new Set([
    'accepted', 'not-sent', 'rejected', 'timeout', 'disabled', 'unknown-before-recovery'
  ]);
  const historyValid = Array.isArray(outcomeHistory) && outcomeHistory.length <= 20 &&
    (outcome === null
      ? outcomeHistory.length === 0
      : outcomeHistory.length > 0 && outcomeHistory.every((entry, index) =>
        entry && entry.actionId === intent.id &&
        entry.idempotencyKey === intent.idempotencyKey &&
        (entry.kind === null || entry.kind === intent.kind) &&
        allowedTransports.has(entry.transportOutcome) &&
        entry.resolution && ['visible', 'not-visible', 'uncertain'].includes(entry.resolution.state) &&
        typeof entry.recordedAt === 'string' &&
        Number.isFinite(Date.parse(entry.recordedAt)) &&
        new Date(Date.parse(entry.recordedAt)).toISOString() === entry.recordedAt &&
        entry.sequence === index + 1 &&
        (entry.communityReservationReleased !== true ||
          (entry.resolution.state === 'not-visible' &&
            entry.resolution.retryable === false &&
            ['not-sent', 'rejected'].includes(entry.transportOutcome))
        )
      ) &&
      outcome.actionId === intent.id &&
      outcome.idempotencyKey === intent.idempotencyKey &&
      allowedTransports.has(outcome.transportOutcome) &&
      outcome.transportOutcome === outcomeHistory[outcomeHistory.length - 1].transportOutcome &&
      outcome.resolution?.state === outcomeHistory[outcomeHistory.length - 1].resolution.state &&
      outcome.recordedAt === outcomeHistory[outcomeHistory.length - 1].recordedAt
    );
  const outcomeValid = historyValid &&
    (submission.state !== 'readback-saved' || outcome !== null) &&
    (outcome === null || (
      outcome && typeof outcome === 'object' &&
      outcome.resolution && ['visible', 'not-visible', 'uncertain'].includes(outcome.resolution.state) &&
      typeof outcome.recordedAt === 'string' &&
      Number.isFinite(Date.parse(outcome.recordedAt)) &&
      (!submission.receipt || submission.receipt.transportOutcome === outcome.transportOutcome) &&
      (submission.state !== 'readback-saved' ||
        submission.resolutionState === outcome.resolution.state)
    ));
  if (!outcomeValid) return { reason: 'reservation-public-action-outcome-mismatch' };
  return {
    publicAction: Object.freeze({
      intent: Object.freeze({
        id: intent.id,
        idempotencyKey: intent.idempotencyKey,
        kind: intent.kind,
        sourceId: intent.sourceId,
        workProfile: intent.workProfile,
        createdAt: intent.createdAt
      }),
      submission: Object.freeze({
        state: submission.state,
        usageReservationId: submission.usageReservationId ?? null,
        preparedAt: submission.preparedAt ?? null,
        startedAt: submission.startedAt ?? null,
        receipt: submission.receipt ?? null,
        receiptSavedAt: submission.receiptSavedAt ?? null,
        transportOutcome: submission.receipt?.transportOutcome ?? outcome?.transportOutcome ?? null,
        resolutionState: submission.resolutionState ?? outcome?.resolution?.state ?? null,
        completedAt: submission.completedAt ?? null
      }),
      outcome: outcome ? Object.freeze({
        transportOutcome: outcome.transportOutcome ?? null,
        resolutionState: outcome.resolution.state,
        recordedAt: outcome.recordedAt,
        publicReadback: outcome.publicReadback ?? null,
        publicReadbackEvidence: outcome.publicReadbackEvidence ?? null
      }) : null,
      outcomeHistory: Object.freeze(outcomeHistory.map(entry => Object.freeze({
        actionId: entry.actionId,
        idempotencyKey: entry.idempotencyKey,
        ...(entry.kind === null ? {} : { kind: entry.kind }),
        transportOutcome: entry.transportOutcome,
        resolution: Object.freeze({
          state: entry.resolution.state,
          retryable: entry.resolution.retryable === true,
          reason: typeof entry.resolution.reason === 'string' ? entry.resolution.reason : null
        }),
        communityReservationReleased: entry.communityReservationReleased,
        recordedAt: entry.recordedAt,
        sequence: entry.sequence
      })))
    })
  };
}

async function readOwnerInventory(repository, unresolved, dayUtc) {
  const empty = {
    status: 'complete',
    pending: [],
    uncertain: [],
    issues: []
  };
  if (unresolved.length === 0) return empty;
  if (typeof repository.listUnresolvedCommunityActionReservationOwnerCandidates !== 'function' ||
      typeof repository.listJobsByIds !== 'function' ||
      typeof repository.listPublicActionStatesForJobs !== 'function') {
    return {
      ...empty,
      status: 'unavailable',
      issues: [{ reason: 'owner-lookup-unavailable' }]
    };
  }
  const candidates = await repository.listUnresolvedCommunityActionReservationOwnerCandidates();
  if (!Array.isArray(candidates) || candidates.length > 2_000) {
    return {
      ...empty,
      status: 'overflow',
      issues: [{ reason: 'owner-candidate-window-overflow' }]
    };
  }
  const unresolvedKeys = new Set(unresolved.map(item => item.idempotencyKey));
  const byKey = new Map();
  for (const candidate of candidates) {
    if (candidate?.day_utc !== dayUtc || !unresolvedKeys.has(candidate?.idempotency_key)) continue;
    const rows = byKey.get(candidate.idempotency_key) ?? [];
    rows.push(candidate);
    byKey.set(candidate.idempotency_key, rows);
  }
  const issues = [];
  const matched = [];
  for (const reservation of unresolved) {
    const rows = byKey.get(reservation.idempotencyKey) ?? [];
    if (rows.length !== 1) {
      issues.push({
        idempotencyKey: reservation.idempotencyKey,
        reason: rows.length === 0 ? 'reservation-owner-not-found' : 'reservation-owner-duplicate'
      });
      continue;
    }
    const candidate = rows[0];
    if (candidate.bucket !== reservation.bucket ||
        candidate.action_type !== reservation.actionType ||
        candidate.status !== reservation.status ||
        candidate.created_at !== reservation.createdAt ||
        candidate.updated_at !== reservation.updatedAt) {
      issues.push({ idempotencyKey: reservation.idempotencyKey, reason: 'reservation-owner-candidate-mismatch' });
      continue;
    }
    if (typeof candidate.owner_job_id !== 'string' || !candidate.owner_job_id.trim() ||
        typeof candidate.owner_job_state !== 'string' || !candidate.owner_job_state.trim()) {
      issues.push({ idempotencyKey: reservation.idempotencyKey, reason: 'reservation-owner-orphaned' });
      continue;
    }
    matched.push({ reservation, candidate });
  }
  const ownerJobIds = [...new Set(matched.map(item => item.candidate.owner_job_id))];
  const jobs = ownerJobIds.length ? await repository.listJobsByIds(ownerJobIds) : [];
  if (!Array.isArray(jobs)) {
    return {
      ...empty,
      status: 'blocked',
      issues: [...issues, { reason: 'owner-job-read-unavailable' }]
    };
  }
  const jobsById = new Map(jobs.map(job => [job?.id, job]));
  if (jobsById.size !== ownerJobIds.length) {
    issues.push({ reason: 'owner-job-read-incomplete' });
  }
  let actionStates;
  try {
    actionStates = await repository.listPublicActionStatesForJobs(ownerJobIds);
  } catch {
    return {
      ...empty,
      status: 'blocked',
      issues: [...issues, { reason: 'public-action-state-read-failed' }]
    };
  }
  if (!Array.isArray(actionStates) || actionStates.length > 500) {
    return {
      ...empty,
      status: 'overflow',
      issues: [...issues, { reason: 'public-action-state-window-overflow' }]
    };
  }
  const actionStatesByJob = new Map();
  for (const state of actionStates) {
    if (!state || typeof state.jobId !== 'string' || actionStatesByJob.has(state.jobId)) {
      issues.push({ reason: 'public-action-state-duplicate-or-invalid' });
      continue;
    }
    actionStatesByJob.set(state.jobId, state);
  }
  const pending = [];
  const uncertain = [];
  for (const { reservation, candidate } of matched) {
    const job = jobsById.get(candidate.owner_job_id);
    if (!job) {
      issues.push({ idempotencyKey: reservation.idempotencyKey, reason: 'reservation-owner-job-missing' });
      continue;
    }
    const ownerProfile = job.payload?.ownerProfile ?? null;
    const expectedBudgetClass = reservation.bucket === 'ordinary_comment'
      ? 'ordinary-comment' : 'follow-action';
    const expectedKeyPrefix = typeof job.idempotencyKey === 'string'
      ? job.idempotencyKey + ':community:' + dayUtc + ':' : null;
    const ownerMatches = job.id === candidate.owner_job_id &&
      job.state === candidate.owner_job_state &&
      job.createdAt === candidate.owner_created_at &&
      job.updatedAt === candidate.owner_updated_at &&
      typeof expectedKeyPrefix === 'string' &&
      reservation.idempotencyKey.startsWith(expectedKeyPrefix) &&
      job.idempotencyKey === job.kind + ':' + job.sourceId &&
      job.kind === reservation.actionType &&
      ['a', 'b'].includes(ownerProfile) &&
      job.payload?.budgetClass === expectedBudgetClass;
    if (!ownerMatches) {
      issues.push({ idempotencyKey: reservation.idempotencyKey, reason: 'reservation-owner-job-mismatch' });
      continue;
    }
    const actionState = actionStatesByJob.get(job.id);
    if (!actionState) {
      issues.push({ idempotencyKey: reservation.idempotencyKey, reason: 'reservation-public-action-state-not-found' });
      continue;
    }
    const lifecycle = validatePublicActionLifecycle(actionState, job, ownerProfile, null);
    if (!lifecycle.publicAction) {
      issues.push({ idempotencyKey: reservation.idempotencyKey, reason: lifecycle.reason });
      continue;
    }
    const owner = Object.freeze({
      reservationIdempotencyKey: reservation.idempotencyKey,
      status: reservation.status,
      bucket: reservation.bucket,
      actionType: reservation.actionType,
      ownerJob: Object.freeze({
        id: job.id,
        idempotencyKey: job.idempotencyKey,
        kind: job.kind,
        sourceId: job.sourceId,
        state: job.state,
        ownerProfile,
        budgetClass: job.payload.budgetClass
      }),
      publicAction: lifecycle.publicAction
    });
    (reservation.status === 'pending' ? pending : uncertain).push(owner);
  }
  return {
    status: issues.length ? 'blocked' : 'complete',
    pending,
    uncertain,
    issues
  };
}

async function readPublicActionUsageReservationOwnerInventory(repository, seededAtMs) {
  const empty = { status: 'complete', pending: [], unknown: [], issues: [] };
  if (typeof repository.listUnresolvedPublicActionUsageReservationOwnerCandidates !== 'function' ||
      typeof repository.listJobsByIds !== 'function' ||
      typeof repository.listPublicActionStatesForJobs !== 'function') {
    return {
      ...empty,
      status: 'unavailable',
      issues: [{ reason: 'public-action-usage-owner-lookup-unavailable' }]
    };
  }
  let candidates;
  try {
    candidates = await repository.listUnresolvedPublicActionUsageReservationOwnerCandidates();
  } catch {
    return {
      ...empty,
      status: 'blocked',
      issues: [{ reason: 'public-action-usage-owner-candidate-read-failed' }]
    };
  }
  if (!Array.isArray(candidates) || candidates.length > 2_000) {
    return {
      ...empty,
      status: 'overflow',
      issues: [{ reason: 'public-action-usage-owner-candidate-window-overflow' }]
    };
  }
  const publicCandidates = candidates.filter(candidate =>
    ['ordinaryComments', 'notificationReplies'].includes(candidate?.bucket));
  if (publicCandidates.length === 0) return empty;
  const issues = [];
  const byId = new Map();
  for (const candidate of publicCandidates) {
    const id = candidate?.id;
    if (typeof id !== 'string' || !id.trim() || id.length > 256 ||
        /[\u0000-\u001f]/u.test(id) || byId.has(id)) {
      issues.push({ reservationId: typeof id === 'string' ? id : null,
        reason: 'public-action-usage-reservation-id-invalid-or-duplicate' });
      continue;
    }
    byId.set(id, candidate);
  }
  const ownerJobIds = [...new Set(publicCandidates
    .map(candidate => candidate?.job_id)
    .filter(value => typeof value === 'string' && value.trim()))];
  if (ownerJobIds.length > 500) {
    return {
      ...empty,
      status: 'overflow',
      issues: [...issues, { reason: 'public-action-usage-owner-job-window-overflow' }]
    };
  }
  const reservationsByJob = new Map();
  for (const candidate of publicCandidates) {
    if (typeof candidate?.job_id !== 'string') continue;
    const rows = reservationsByJob.get(candidate.job_id) ?? [];
    rows.push(candidate);
    reservationsByJob.set(candidate.job_id, rows);
  }
  for (const [jobId, rows] of reservationsByJob) {
    if (rows.length > 1) {
      issues.push({ jobId, reason: 'public-action-usage-reservation-owner-ambiguous' });
    }
  }
  let jobs;
  try {
    jobs = ownerJobIds.length ? await repository.listJobsByIds(ownerJobIds) : [];
  } catch {
    return {
      ...empty,
      status: 'blocked',
      issues: [...issues, { reason: 'public-action-usage-owner-job-read-failed' }]
    };
  }
  if (!Array.isArray(jobs)) {
    return {
      ...empty,
      status: 'blocked',
      issues: [...issues, { reason: 'public-action-usage-owner-job-read-invalid' }]
    };
  }
  const jobsById = new Map(jobs.map(job => [job?.id, job]));
  if (jobsById.size !== ownerJobIds.length) {
    issues.push({ reason: 'public-action-usage-owner-job-read-incomplete' });
  }
  let actionStates;
  try {
    actionStates = await repository.listPublicActionStatesForJobs(ownerJobIds);
  } catch {
    return {
      ...empty,
      status: 'blocked',
      issues: [...issues, { reason: 'public-action-usage-public-action-state-read-failed' }]
    };
  }
  if (!Array.isArray(actionStates) || actionStates.length > 500) {
    return {
      ...empty,
      status: 'overflow',
      issues: [...issues, { reason: 'public-action-usage-public-action-state-window-overflow' }]
    };
  }
  const actionStatesByJob = new Map();
  for (const state of actionStates) {
    if (!state || typeof state.jobId !== 'string' || actionStatesByJob.has(state.jobId)) {
      issues.push({ reason: 'public-action-usage-public-action-state-duplicate-or-invalid' });
      continue;
    }
    actionStatesByJob.set(state.jobId, state);
  }
  const pending = [];
  const unknown = [];
  for (const candidate of publicCandidates) {
    const reservationId = candidate.id;
    if (!byId.has(reservationId)) continue;
    const bucket = candidate.bucket;
    const expectedKind = bucket === 'ordinaryComments' ? 'ordinary-comment' : 'notification-reply';
    const expectedChain = [bucket, 'commentReplyAttempts'];
    let chain;
    try {
      chain = JSON.parse(candidate.chain_json);
    } catch {
      issues.push({ reservationId, reason: 'public-action-usage-reservation-chain-invalid' });
      continue;
    }
    const createdAtMs = Date.parse(candidate.created_at ?? '');
    const updatedAtMs = Date.parse(candidate.updated_at ?? '');
    const candidateDayValid = validUtcDay(candidate.day_utc) &&
      Number.isFinite(createdAtMs) &&
      new Date(createdAtMs).toISOString() === candidate.created_at &&
      new Date(createdAtMs).toISOString().slice(0, 10) === candidate.day_utc &&
      Number.isFinite(updatedAtMs) &&
      new Date(updatedAtMs).toISOString() === candidate.updated_at &&
      createdAtMs <= updatedAtMs && updatedAtMs <= seededAtMs;
    const reservationValid = candidateDayValid &&
      ['pending', 'unknown'].includes(candidate.status) &&
      Number.isFinite(candidate.estimate) && candidate.estimate > 0 &&
      candidate.actual === null &&
      Array.isArray(chain) && JSON.stringify(chain) === JSON.stringify(expectedChain) &&
      typeof candidate.job_id === 'string' && candidate.job_id.trim();
    if (!reservationValid) {
      issues.push({ reservationId, reason: 'public-action-usage-reservation-record-invalid' });
      continue;
    }
    const rowsForJob = reservationsByJob.get(candidate.job_id) ?? [];
    if (rowsForJob.length !== 1) continue;
    const job = jobsById.get(candidate.job_id);
    if (!job || job.id !== candidate.job_id ||
        job.state !== candidate.owner_state ||
        job.createdAt !== candidate.owner_created_at ||
        job.updatedAt !== candidate.owner_updated_at ||
        job.kind !== expectedKind ||
        !['a', 'b'].includes(job.payload?.ownerProfile) ||
        typeof job.idempotencyKey !== 'string' || !job.idempotencyKey.trim()) {
      issues.push({ reservationId, reason: 'public-action-usage-reservation-owner-job-mismatch' });
      continue;
    }
    const ownerProfile = job.payload.ownerProfile;
    const actionState = actionStatesByJob.get(job.id);
    const lifecycle = validatePublicActionLifecycle(actionState, job, ownerProfile, reservationId);
    if (!lifecycle.publicAction) {
      issues.push({ reservationId, reason: lifecycle.reason });
      continue;
    }
    if (lifecycle.publicAction.submission.state === 'prepared' &&
        (job.state !== 'running' || candidate.status !== 'pending')) {
      issues.push({ reservationId, reason: 'public-action-usage-prepared-owner-state-mismatch' });
      continue;
    }
    const owner = Object.freeze({
      reservationId,
      bucket,
      chain: Object.freeze(expectedChain),
      estimate: Number(candidate.estimate),
      actual: null,
      dayUtc: candidate.day_utc,
      status: candidate.status,
      ownerJob: Object.freeze({
        id: job.id,
        idempotencyKey: job.idempotencyKey,
        kind: job.kind,
        sourceId: job.sourceId,
        state: job.state,
        ownerProfile
      }),
      publicAction: lifecycle.publicAction
    });
    (candidate.status === 'pending' ? pending : unknown).push(owner);
  }
  return {
    status: issues.length ? 'blocked' : 'complete',
    pending,
    unknown,
    issues
  };
}

/**
 * Read the bounded D1 community reservation ledger into the exact seed shape
 * accepted by the offline Activity-Control state machine. This is read-only:
 * callers must still pass unresolved counts to seedDay, whose gate rejects
 * pending or uncertain reservations.
 */
export async function readD1CommunityReservationSeed({ repository, dayUtc, seededAt } = {}) {
  if (!repository || typeof repository.listCommunityActionReservations !== 'function') {
    throw new TypeError('D1 community reservation repository is required');
  }
  if (!validUtcDay(dayUtc)) throw new TypeError('invalid-community-seed-day');
  const seededAtMs = validIsoTimestamp(seededAt, 'seeded-at');
  if (new Date(seededAtMs).toISOString().slice(0, 10) !== dayUtc) {
    throw new TypeError('community-seed-day-mismatch');
  }
  const source = await repository.listCommunityActionReservations(dayUtc);
  if (!Array.isArray(source) || source.length > MAX_SEEDED_RESERVATIONS) {
    throw new Error('community-seed-window-invalid-or-overflowed');
  }
  const seen = new Set();
  const validated = source.map(record => {
    const item = validateReservation(record, dayUtc, seededAtMs);
    if (seen.has(item.idempotencyKey)) throw new Error('duplicate-community-seed-idempotency-key');
    seen.add(item.idempotencyKey);
    return item;
  });
  const counts = {
    joinedCommentCommitted: validated.filter(item =>
      item.bucket === 'ordinary_comment' && item.status === 'settled').length,
    followCommitted: validated.filter(item =>
      item.bucket === 'follow' && item.status === 'settled').length,
    pendingCommunityReservations: validated.filter(item => item.status === 'pending').length,
    uncertainCommunityReservations: validated.filter(item => item.status === 'uncertain').length
  };
  const ownerInventory = await readOwnerInventory(
    repository,
    validated.filter(item => item.status === 'pending' || item.status === 'uncertain'),
    dayUtc
  );
  const publicActionUsageOwnerInventory = await readPublicActionUsageReservationOwnerInventory(
    repository, seededAtMs
  );
  if (counts.joinedCommentCommitted > COMMUNITY_ACTION_LIMITS.ordinary_comment ||
      counts.followCommitted > COMMUNITY_ACTION_LIMITS.follow) {
    throw new Error('community-seed-bucket-overflow');
  }
  return Object.freeze({
    communityReservations: Object.freeze(validated.filter(item => item.status === 'settled')),
    pendingCommunityReservationOwners: Object.freeze(ownerInventory.pending),
    uncertainCommunityReservationOwners: Object.freeze(ownerInventory.uncertain),
    communityReservationOwnerInventoryStatus: ownerInventory.status,
    communityReservationOwnerInventoryIssues: Object.freeze(ownerInventory.issues),
    pendingPublicActionUsageReservationOwners: Object.freeze(publicActionUsageOwnerInventory.pending),
    unknownPublicActionUsageReservationOwners: Object.freeze(publicActionUsageOwnerInventory.unknown),
    publicActionUsageReservationOwnerInventoryStatus: publicActionUsageOwnerInventory.status,
    publicActionUsageReservationOwnerInventoryIssues: Object.freeze(publicActionUsageOwnerInventory.issues),
    ...counts,
    totalReservations: validated.length
  });
}
