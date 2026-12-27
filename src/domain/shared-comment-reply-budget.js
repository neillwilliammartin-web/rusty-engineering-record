import { COMMENT_POLICY } from './comment-policy.js';
import { isD1DailyRowReadLimitError } from '../persistence/d1-resource-errors.js';

/**
 * The ordinary/notification ledger and joined-discussion reservation store are
 * durable but separate. Each ledger's committed total already includes pending
 * and uncertain reservations; keep those amounts as diagnostics, not a second
 * deduction from remaining capacity.
 */
export async function getSharedCommentReplyBudget(storage, now) {
  if (typeof storage?.getBudgetSnapshot !== 'function' ||
      (typeof storage?.getSharedCommentReplyBudgetSnapshot !== 'function' &&
       typeof storage?.getCommunityActionBudgetSnapshot !== 'function')) {
    return { ok: false, reason: 'shared-comment-reply-budget-store-unavailable' };
  }
  try {
    const countOrNull = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
    if (typeof storage.getSharedCommentReplyBudgetSnapshot === 'function') {
      const [combined, shared] = await Promise.all([
        storage.getSharedCommentReplyBudgetSnapshot(now),
        storage.getBudgetSnapshot('commentReplyAttempts', now)
      ]);
      const sharedCommitted = Number(combined?.sharedCommitted);
      const joinedCommitted = Number(combined?.joinedCommitted);
      const committed = Number(combined?.committed);
      const profileACommitted = countOrNull(combined?.profileACommitted) ?? committed;
      const profileBCommitted = countOrNull(combined?.profileBCommitted) ?? committed;
      const profileUnknownCommitted = countOrNull(combined?.profileUnknownCommitted) ?? committed;
      const sharedPending = countOrNull(combined?.sharedPending);
      const sharedUncertain = countOrNull(combined?.sharedUncertain);
      const joinedPending = countOrNull(combined?.joinedPending);
      const joinedUncertain = countOrNull(combined?.joinedUncertain);
      if (![sharedCommitted, joinedCommitted, committed, profileACommitted, profileBCommitted,
        profileUnknownCommitted, sharedPending, sharedUncertain, joinedPending, joinedUncertain]
        .every(value => Number.isFinite(value) && value >= 0) ||
          Number(combined?.limit) !== COMMENT_POLICY.PER_DAY) {
        return { ok: false, reason: 'shared-comment-reply-budget-snapshot-incomplete' };
      }
      const reserved = sharedPending + sharedUncertain + joinedPending + joinedUncertain;
      return {
        ok: true,
        committed,
        reserved,
        sharedCommitted,
        joinedCommitted,
        profileACommitted,
        profileBCommitted,
        profileUnknownCommitted,
        sharedUsed: countOrNull(combined.sharedUsed),
        sharedPending,
        sharedUncertain,
        joinedUsed: countOrNull(combined.joinedUsed),
        joinedPending,
        joinedUncertain,
        limit: COMMENT_POLICY.PER_DAY,
        remaining: Math.max(0, COMMENT_POLICY.PER_DAY - committed),
        parentStatus: typeof shared?.status === 'string' ? shared.status : null,
        parentReason: typeof shared?.reason === 'string' ? shared.reason : null,
        parentRetryAt: typeof shared?.retryAt === 'string' ? shared.retryAt : null,
        snapshotAt: typeof combined.snapshotAt === 'string' ? combined.snapshotAt : null
      };
    }
    const [shared, community] = await Promise.all([
      storage.getBudgetSnapshot('commentReplyAttempts', now),
      storage.getCommunityActionBudgetSnapshot(now)
    ]);
    if (shared?.status === 'unknown' || community?.status === 'unknown' ||
        community?.available === false) {
      return { ok: false, reason: 'shared-comment-reply-budget-snapshot-unknown' };
    }
    const sharedCommitted = Number(shared?.committed);
    const joinedCommitted = Number(community?.buckets?.ordinary_comment?.committed);
    if (!Number.isFinite(sharedCommitted) || sharedCommitted < 0 ||
        !Number.isFinite(joinedCommitted) || joinedCommitted < 0) {
      return { ok: false, reason: 'shared-comment-reply-budget-snapshot-incomplete' };
    }
    const committed = sharedCommitted + joinedCommitted;
    const sharedPending = countOrNull(shared?.pending);
    const sharedUncertain = countOrNull(shared?.uncertain);
    const joinedPending = countOrNull(community?.buckets?.ordinary_comment?.pending);
    const joinedUncertain = countOrNull(community?.buckets?.ordinary_comment?.uncertain);
    if (![sharedPending, sharedUncertain, joinedPending, joinedUncertain]
      .every(value => Number.isFinite(value) && value >= 0)) {
      return { ok: false, reason: 'shared-comment-reply-budget-snapshot-incomplete' };
    }
    const reserved = sharedPending + sharedUncertain + joinedPending + joinedUncertain;
    return {
      ok: true,
      committed,
      reserved,
      sharedCommitted,
      joinedCommitted,
      profileACommitted: committed,
      profileBCommitted: committed,
      profileUnknownCommitted: committed,
      sharedUsed: countOrNull(shared?.used),
      sharedPending,
      sharedUncertain,
      joinedUsed: countOrNull(community?.buckets?.ordinary_comment?.used),
      joinedPending,
      joinedUncertain,
      limit: COMMENT_POLICY.PER_DAY,
      remaining: Math.max(0, COMMENT_POLICY.PER_DAY - committed),
      parentStatus: typeof shared?.status === 'string' ? shared.status : null,
      parentReason: typeof shared?.reason === 'string' ? shared.reason : null,
      parentRetryAt: typeof shared?.retryAt === 'string' ? shared.retryAt : null
    };
  } catch (error) {
    if (isD1DailyRowReadLimitError(error)) throw error;
    return { ok: false, reason: 'shared-comment-reply-budget-read-failed' };
  }
}
