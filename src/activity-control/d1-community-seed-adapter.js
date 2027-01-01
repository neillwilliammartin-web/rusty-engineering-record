import { COMMUNITY_ACTION_LIMITS } from '../domain/community-action-budget.js';

const MAX_SEEDED_RESERVATIONS = Object.values(COMMUNITY_ACTION_LIMITS)
  .reduce((total, limit) => total + limit, 0);

function validUtcDay(value) {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(value)) return false;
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
  if (counts.joinedCommentCommitted > COMMUNITY_ACTION_LIMITS.ordinary_comment ||
      counts.followCommitted > COMMUNITY_ACTION_LIMITS.follow) {
    throw new Error('community-seed-bucket-overflow');
  }
  return Object.freeze({
    communityReservations: Object.freeze(validated.filter(item => item.status === 'settled')),
    ...counts,
    totalReservations: validated.length
  });
}
