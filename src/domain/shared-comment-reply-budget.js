import { COMMENT_POLICY } from './comment-policy.js';
import { isD1DailyRowReadLimitError } from '../persistence/d1-resource-errors.js';

/**
 * The ordinary/notification ledger and joined-discussion reservation store are
 * durable but separate. The heartbeat lease serialises public actions, so this
 * read-before-reserve check safely combines their committed totals.
 */
export async function getSharedCommentReplyBudget(storage, now) {
  if (typeof storage?.getBudgetSnapshot !== 'function' ||
      typeof storage?.getCommunityActionBudgetSnapshot !== 'function') {
    return { ok: false, reason: 'shared-comment-reply-budget-store-unavailable' };
  }
  try {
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
    const countOrNull = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
    return {
      ok: true,
      committed,
      sharedCommitted,
      joinedCommitted,
      sharedUsed: countOrNull(shared?.used),
      sharedPending: countOrNull(shared?.pending),
      sharedUncertain: countOrNull(shared?.uncertain),
      joinedUsed: countOrNull(community?.buckets?.ordinary_comment?.used),
      joinedPending: countOrNull(community?.buckets?.ordinary_comment?.pending),
      joinedUncertain: countOrNull(community?.buckets?.ordinary_comment?.uncertain),
      limit: COMMENT_POLICY.PER_DAY,
      remaining: Math.max(0, COMMENT_POLICY.PER_DAY - committed),
      // Preserve the parent ledger decision from this same read. A child
      // action bucket can be available while its parent is temporarily held.
      parentStatus: typeof shared?.status === 'string' ? shared.status : null,
      parentReason: typeof shared?.reason === 'string' ? shared.reason : null,
      parentRetryAt: typeof shared?.retryAt === 'string' ? shared.retryAt : null
    };
  } catch (error) {
    if (isD1DailyRowReadLimitError(error)) throw error;
    return { ok: false, reason: 'shared-comment-reply-budget-read-failed' };
  }
}
