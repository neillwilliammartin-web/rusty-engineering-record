export const INITIAL_DISCUSSION_PROMPT_VERSION = 'rusty-final-v6-question-first-pass-2026-12-26';
export const DISCUSSION_MAX_AGE_HOURS = 72;

const TERMINAL_SKIP_REASONS = new Set([
  'no-worthy-contribution',
  'comment-self-check-failed',
  'writing-quality-rejected',
  'comment-incomplete-or-unpunctuated',
  'comment-too-long',
  'discussion-expired'
]);

export function isPromptRevisionRetryCandidate(item) {
  return item?.status === 'ai-skipped' &&
    item.lastDraftReason === 'writing-quality-rejected' &&
    Number(item.draftQaAttemptCount ?? 0) > 0 &&
    Number(item.draftAttemptCount ?? 0) <= 1 &&
    item.draftPromptVersion !== INITIAL_DISCUSSION_PROMPT_VERSION;
}

export function isLegacyMisclassifiedPipelineCandidate(item) {
  return item?.status === 'ai-skipped' &&
    item.lastDraftReason === 'ai-request-failed' &&
    item.terminalSkip !== true &&
    Number(item.draftAttemptCount ?? 0) <= 1 &&
    Number(item.draftQaAttemptCount ?? 0) === 0;
}

export function isTerminallySkippedDiscussionCandidate(item) {
  return !isPromptRevisionRetryCandidate(item) && (
    item?.terminalSkip === true ||
    (item?.status === 'ai-skipped' &&
      (Number(item.draftQaAttemptCount ?? 0) > 0 ||
        TERMINAL_SKIP_REASONS.has(item.lastDraftReason)))
  );
}

/**
 * Keep candidate scheduling and candidate execution aligned with the
 * existing editorial retry/cooldown policy. nowMs is epoch milliseconds.
 */
export function isDiscussionCandidateExpired(item, nowMs, maxAgeHours = DISCUSSION_MAX_AGE_HOURS) {
  if (!item || typeof item !== 'object' || !Number.isFinite(nowMs)) return false;
  const maxAge = Number.isFinite(maxAgeHours) && maxAgeHours > 0 ? maxAgeHours : 72;
  const candidateAt = [item.sourceCreatedAt, item.firstDiscoveredAt, item.createdAt]
    .map(value => Date.parse(value ?? ''))
    .find(Number.isFinite);
  return Number.isFinite(candidateAt) && nowMs - candidateAt > maxAge * 60 * 60_000;
}

export function isDiscussionCandidateTemporarilySkipped(item, nowMs) {
  if (!item || typeof item !== 'object' || !Number.isFinite(nowMs)) return true;
  if (['join-queued', 'comment-queued'].includes(item.status) || isTerminallySkippedDiscussionCandidate(item)) return true;
  if (item.status === 'ai-skipped' && item.skipUntil &&
      Date.parse(item.skipUntil) > nowMs &&
      !isLegacyMisclassifiedPipelineCandidate(item)) return true;
  if (item.nextAttemptAt && Date.parse(item.nextAttemptAt) > nowMs) return true;
  if (item.status === 'ai-deferred' && Number(item.draftQaAttemptCount ?? 0) > 0 &&
      Number.isFinite(Date.parse(item.lastDraftAttemptAt ?? '')) &&
      Date.parse(item.lastDraftAttemptAt) + 24 * 60 * 60_000 > nowMs) return true;
  return false;
}
