import { COMMENT_POLICY } from './comment-policy.js';

/**
 * Both D1 and in-memory repositories expose commentReplyAttempts as the
 * combined ordinary-comment, notification-reply and joined-discussion total.
 * Reading it once avoids double-counting the joined-discussion sub-bucket.
 * Atomic reservation writers on both sides enforce the same 45-action ceiling.
 */
export async function getSharedCommentReplyBudget(storage, now) {
  if (typeof storage?.getBudgetSnapshot !== 'function') {
    return { ok: false, reason: 'shared-comment-reply-budget-store-unavailable' };
  }
  try {
    const shared = await storage.getBudgetSnapshot('commentReplyAttempts', now);
    const committed = Number(shared?.committed);
    const dayUtc = new Date(Date.parse(now)).toISOString().slice(0, 10);
    if (shared?.dayUtc !== dayUtc || !Number.isFinite(committed) ||
        committed < 0 || shared?.status === 'unknown') {
      return { ok: false, reason: 'shared-comment-reply-budget-snapshot-incomplete' };
    }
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
