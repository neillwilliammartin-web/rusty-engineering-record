import { COMMENT_POLICY } from './comment-policy.js';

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
    const dayUtc = new Date(Date.parse(now)).toISOString().slice(0, 10);
    const sharedCommitted = Number(shared?.committed);
    const joined = community?.buckets?.ordinary_comment;
    const joinedCommitted = Number(joined?.committed);
    if (shared?.dayUtc !== dayUtc || community?.dayUtc !== dayUtc ||
        joined?.dayUtc !== dayUtc ||
        !Number.isFinite(sharedCommitted) || sharedCommitted < 0 ||
        !Number.isFinite(joinedCommitted) || joinedCommitted < 0) {
      return { ok: false, reason: 'shared-comment-reply-budget-snapshot-incomplete' };
    }
    const committed = sharedCommitted + joinedCommitted;
    return {
      ok: true,
      committed,
      limit: COMMENT_POLICY.PER_DAY,
      remaining: Math.max(0, COMMENT_POLICY.PER_DAY - committed)
    };
  } catch {
    return { ok: false, reason: 'shared-comment-reply-budget-read-failed' };
  }
}
