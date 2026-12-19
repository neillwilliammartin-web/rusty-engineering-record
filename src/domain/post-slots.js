import { getUtcInstantForLondonSlot } from './time.js';

// Recovery schema/version only: this is not evidence of which model actually wrote a post.
// The invoked provider is recorded separately as postDraftProviderModel from AI.run.
export const POST_DRAFT_RECOVERY_VERSION = 'gpt-oss-low-reasoning-v3-2026-12-18';

const definitions = [
  ['participation', 9, 'participation'],
  ['provocative-opinion', 12, 'provocative opinion'],
  ['interesting-discovery', 14, 'interesting discovery'],
  ['everyday-verdict', 18, 'everyday Rusty verdict'],
  ['mischief-humour', 21, 'mischief and humour']
];

export function createDailyPostSlots(localDate) {
  return definitions.map(([name, hour, theme]) => {
    const converted = getUtcInstantForLondonSlot(localDate, hour, 0);
    if (!converted.ok) throw new RangeError(`Cannot schedule ${name}: ${converted.reason}`);
    return {
      key: `${localDate}:${name}`,
      localDate,
      name,
      localTime: `${String(hour).padStart(2, '0')}:00`,
      theme,
      scheduledAtUtc: converted.utcIso,
      state: 'queued'
    };
  });
}

export function canPublishPost({ utcDateCount, slotState }) {
  if (!Number.isInteger(utcDateCount) || utcDateCount < 0) {
    throw new TypeError('utcDateCount must be a non-negative integer');
  }
  if (utcDateCount >= 5) {
    return { allowed: false, reason: 'utc-daily-post-limit-reached' };
  }
  if (slotState !== 'queued' && slotState !== 'deferred') {
    return { allowed: false, reason: 'slot-not-retryable' };
  }
  return { allowed: true, reason: 'slot-ready' };
}
