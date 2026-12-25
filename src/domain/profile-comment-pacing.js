import { COMMENT_POLICY } from './comment-policy.js';
const WAKE_MINUTE = Object.freeze({ a: 15, b: 45 });
function parseNow(now) { const t = Date.parse(now); if (!Number.isFinite(t)) throw new TypeError('valid UTC timestamp required'); return new Date(t); }
function wakeMinute(profile) { const m = WAKE_MINUTE[profile]; if (m === undefined) throw new TypeError('work profile must be a or b'); return m; }
export function profileHeartbeatIndex(now, profile) { const d = parseNow(now); return Math.max(0, Math.min(24, d.getUTCHours() + (d.getUTCMinutes() >= wakeMinute(profile) ? 1 : 0))); }
export function profileCommentAllowance(now, profile) { const n = profileHeartbeatIndex(now, profile); return Math.min(COMMENT_POLICY.PER_PROFILE_PER_DAY, n + (n >= 12 ? 1 : 0)); }
export function nextProfileCommentWake(now, profile) { const d = parseNow(now), n = new Date(d); n.setUTCMinutes(wakeMinute(profile), 0, 0); if (n.getTime() <= d.getTime()) n.setUTCHours(n.getUTCHours() + 1); return n.toISOString(); }
function midnight(now) { const d = parseNow(now); d.setUTCHours(24, 0, 0, 0); return d.toISOString(); }
function earliestWake(now, ps) { return ps.map(p => nextProfileCommentWake(now, p)).sort((a,b)=>Date.parse(a)-Date.parse(b))[0]; }
export function getProfileCommentPacingHold({ now, actionProfile = null, currentWorkProfile = null, profileACommitted, profileBCommitted } = {}) {
  const validCommitted = value => Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
  if (!validCommitted(profileACommitted) || !validCommitted(profileBCommitted))
    return { reason: 'profile-comment-budget-unavailable', nextAttemptAt: earliestWake(now, ['a','b']) };
  // A fractional reservation must consume the next whole action slot. Rounding
  // up prevents a partial legacy reservation from creating an extra comment.
  const profileA = Math.ceil(profileACommitted);
  const profileB = Math.ceil(profileBCommitted);
  if (actionProfile === 'a' || actionProfile === 'b') {
    const n = actionProfile === 'a' ? profileA : profileB;
    if (n >= COMMENT_POLICY.PER_PROFILE_PER_DAY) return { reason: 'profile-comment-daily-limit', nextAttemptAt: midnight(now) };
    if (currentWorkProfile !== actionProfile) return { reason: 'comment-profile-mismatch', nextAttemptAt: nextProfileCommentWake(now, actionProfile) };
    if (n >= profileCommentAllowance(now, actionProfile)) return { reason: 'profile-comment-pacing', nextAttemptAt: nextProfileCommentWake(now, actionProfile) };
    return null;
  }
  if (profileA >= COMMENT_POLICY.PER_PROFILE_PER_DAY || profileB >= COMMENT_POLICY.PER_PROFILE_PER_DAY)
    return { reason: 'profile-comment-daily-limit', nextAttemptAt: midnight(now) };
  const blocked = [];
  if (profileA >= profileCommentAllowance(now,'a')) blocked.push('a');
  if (profileB >= profileCommentAllowance(now,'b')) blocked.push('b');
  return blocked.length ? { reason: 'profile-comment-pacing', nextAttemptAt: earliestWake(now, blocked) } : null;
}
