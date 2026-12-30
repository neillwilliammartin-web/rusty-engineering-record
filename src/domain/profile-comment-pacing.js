import { COMMENT_POLICY } from './comment-policy.js';

const WAKE_MINUTE = Object.freeze({ a: 15, b: 45 });

function parseNow(now) {
  const timestamp = Date.parse(now);
  if (!Number.isFinite(timestamp)) throw new TypeError('valid UTC timestamp required');
  return new Date(timestamp);
}

function wakeMinute(profile) {
  const minute = WAKE_MINUTE[profile];
  if (minute === undefined) throw new TypeError('work profile must be a or b');
  return minute;
}

export function profileHeartbeatIndex(now, profile) {
  const date = parseNow(now);
  return Math.max(0, Math.min(24, date.getUTCHours() + (date.getUTCMinutes() >= wakeMinute(profile) ? 1 : 0)));
}

// This is a paced opportunity target, not a hard per-profile daily cap.
export function profileCommentAllowance(now, profile) {
  const count = profileHeartbeatIndex(now, profile);
  return Math.min(COMMENT_POLICY.PER_PROFILE_PER_DAY, count + (count >= 12 ? 1 : 0));
}

export function nextProfileCommentWake(now, profile) {
  const date = parseNow(now);
  date.setUTCMinutes(wakeMinute(profile), 0, 0);
  if (date.getTime() <= Date.parse(now)) date.setUTCHours(date.getUTCHours() + 1);
  return date.toISOString();
}

export function pacedCommentAllowance(now) {
  const instant = Date.parse(now);
  if (!Number.isFinite(instant)) return 0;
  const date = new Date(instant);
  const profileAllowance = COMMENT_POLICY.PER_PROFILE_PER_DAY;
  const allowanceAtWakeCount = count =>
    Math.floor((Math.min(24, count) * profileAllowance) / 24 + 0.5);
  const profileAWakes = date.getUTCHours() + (date.getUTCMinutes() >= 15 ? 1 : 0);
  const profileBWakes = date.getUTCHours() + (date.getUTCMinutes() >= 45 ? 1 : 0);
  return Math.min(COMMENT_POLICY.PER_DAY,
    Math.max(1, allowanceAtWakeCount(profileAWakes) + allowanceAtWakeCount(profileBWakes)));
}

function nextOfficialCronWake(now) {
  const date = parseNow(now);
  const minute = date.getUTCMinutes();
  if (minute < 15) date.setUTCMinutes(15, 0, 0);
  else if (minute < 45) date.setUTCMinutes(45, 0, 0);
  else date.setUTCHours(date.getUTCHours() + 1, 15, 0, 0);
  return date.toISOString();
}

function nextPacedCommentWake(now, committed) {
  const utcDate = String(now).slice(0, 10);
  const committedCount = Math.max(0, Math.ceil(Number(committed) || 0));
  let candidate = nextOfficialCronWake(now);
  for (let index = 0; index < 48; index += 1) {
    if (candidate.slice(0, 10) !== utcDate) {
      const next = parseNow(now);
      next.setUTCHours(24, 0, 0, 0);
      return next.toISOString();
    }
    if (pacedCommentAllowance(candidate) > committedCount) return candidate;
    candidate = nextOfficialCronWake(candidate);
  }
  const next = parseNow(now);
  next.setUTCHours(24, 0, 0, 0);
  return next.toISOString();
}

function midnight(now) {
  const date = parseNow(now);
  date.setUTCHours(24, 0, 0, 0);
  return date.toISOString();
}

export function getProfileCommentPacingHold({
  now,
  actionProfile = null,
  currentWorkProfile = null,
  sharedCommitted
} = {}) {
  if (!Number.isFinite(sharedCommitted) || sharedCommitted < 0 ||
      sharedCommitted > Number.MAX_SAFE_INTEGER) {
    return { reason: 'profile-comment-budget-unavailable', nextAttemptAt: nextOfficialCronWake(now) };
  }

  if ((actionProfile === 'a' || actionProfile === 'b') && currentWorkProfile !== actionProfile) {
    return { reason: 'comment-profile-mismatch', nextAttemptAt: nextProfileCommentWake(now, actionProfile) };
  }

  // The 25/25 split controls paced opportunities only. Unused capacity remains
  // in the shared pool; the durable combined ledger is the sole 50/day ceiling.
  const committed = Math.ceil(sharedCommitted);
  if (committed >= COMMENT_POLICY.PER_DAY) {
    return { reason: 'profile-comment-daily-limit', nextAttemptAt: midnight(now) };
  }
  if (committed >= pacedCommentAllowance(now)) {
    return { reason: 'profile-comment-pacing', nextAttemptAt: nextPacedCommentWake(now, committed) };
  }
  return null;
}
