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

async function readOwnerInventory(repository, unresolved, dayUtc) {
  const empty = {
    status: 'complete',
    pending: [],
    uncertain: [],
    issues: []
  };
  if (unresolved.length === 0) return empty;
  if (typeof repository.listUnresolvedCommunityActionReservationOwnerCandidates !== 'function' ||
      typeof repository.listJobsByIds !== 'function') {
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
      })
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
    ...counts,
    totalReservations: validated.length
  });
}
