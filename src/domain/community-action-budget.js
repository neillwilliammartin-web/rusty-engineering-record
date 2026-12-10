import { COMMENT_POLICY } from './comment-policy.js';

export const COMMUNITY_ACTION_LIMITS = Object.freeze({
  follow: 3,
  ordinary_comment: COMMENT_POLICY.ORDINARY_AND_JOINED_PER_DAY
});

const actionBuckets = Object.freeze({
  'follow-agent': 'follow',
  'thread-participation': 'ordinary_comment'
});

const validText = (value, field, max = 200) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new TypeError(`${field} must be non-empty and at most ${max} characters`);
  }
  return value.trim();
};

export function communityActionBucket(actionType) {
  const bucket = actionBuckets[actionType];
  if (!bucket) throw new TypeError('unsupported community action type');
  return bucket;
}

export function validateCommunityActionReservation(input) {
  const idempotencyKey = validText(input?.idempotencyKey, 'idempotencyKey');
  const actionType = validText(input?.actionType, 'actionType', 40);
  const bucket = communityActionBucket(actionType);
  const milliseconds = Date.parse(input?.now);
  if (typeof input?.now !== 'string' || !Number.isFinite(milliseconds)) {
    throw new TypeError('now must be a valid timestamp');
  }
  const createdAt = new Date(milliseconds).toISOString();
  return Object.freeze({
    idempotencyKey,
    actionType,
    bucket,
    dayUtc: createdAt.slice(0, 10),
    createdAt,
    amount: 1,
    dailyLimit: COMMUNITY_ACTION_LIMITS[bucket]
  });
}

export function validateCommunityActionRelease(verifiedNotVisible) {
  if (verifiedNotVisible !== true) {
    throw new Error('community action reservation can only be released after public readback confirms it is not visible');
  }
  return true;
}

export function validateCommunityActionSettlement(verifiedVisible) {
  if (verifiedVisible !== true) {
    throw new Error('community action reservation can only be settled after public readback confirms it is visible');
  }
  return true;
}
