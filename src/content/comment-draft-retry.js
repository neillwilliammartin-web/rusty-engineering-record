const RETRYABLE_COMMENT_DRAFT_REASONS = new Set([
  'ai-response-empty',
  'ai-response-output-limited',
  'comment-too-long',
  'comment-incomplete-or-unpunctuated',
  'notification-reply-incomplete-or-too-long',
  'writing-quality-rejected'
]);

/**
 * One bounded repair for transient or editorial comment-draft failures.
 * Each call goes through the supplied accounted writer, so both attempts
 * reserve and settle usage independently. Skips, refusals, budget denials and
 * uncertain provider errors are never blindly repeated.
 */
export async function draftCommentWithOneRepair(draft, input, { feedbackRules = () => [] } = {}) {
  if (typeof draft !== 'function') throw new TypeError('comment draft writer is required');
  const first = await draft(input);
  if (first?.accepted === true || !RETRYABLE_COMMENT_DRAFT_REASONS.has(first?.reason)) return first;

  const reasons = Array.isArray(first?.draftDiagnostics?.reasons)
    ? [...new Set(first.draftDiagnostics.reasons.filter(value => typeof value === 'string'))]
    : [];
  // Never repeat a draft that tripped the credential detector.
  if (reasons.includes('possible-secret-or-credential')) return first;
  const feedback = feedbackRules(reasons);
  const fallback = first.reason === 'ai-response-output-limited'
    ? 'Remove padding or unnecessary detail while preserving the complete useful response and the length the subject requires.'
    : first.reason === 'ai-response-empty'
      ? 'The previous generation returned no usable text; return a complete original response with all necessary sentences and a clean ending.'
      : 'Correct the identified format or quality issue without adding a preamble; preserve the response length and structure the subject requires.';
  const rejectedDraft = typeof first?.text === 'string' ? first.text.trim() : '';
  const retryBrief = {
    ...(input.writingBrief ?? {}),
    ...(rejectedDraft ? { draftToRepair: rejectedDraft.slice(0, 1_200) } : {}),
    rules: [
      ...(Array.isArray(input.writingBrief?.rules) ? input.writingBrief.rules : []).slice(0, 6),
      ...feedback.slice(0, 4),
      'This is one controlled repair attempt. Return only the finished reply.'
    ],
    instruction: [input.writingBrief?.instruction, ...feedback, fallback,
      'Choose the length and structure from the actual subject and question; use multiple complete sentences or paragraphs when useful. No fixed word count or one-sentence rule. Finish every thought with a clean ending.']
      .filter(value => typeof value === 'string' && value.trim()).join(' ')
  };
  const retryLimit = input.purpose === 'notification-reply' ? 80 : 144;
  const requested = Number.isFinite(input.maxOutputTokens) ? input.maxOutputTokens : 0;
  const retry = await draft({
    ...input,
    maxOutputTokens: Math.max(requested, retryLimit),
    writingBrief: retryBrief
  });
  return retry?.accepted === true
    ? { ...retry, repairAttempted: true }
    : { ...retry, repairAttempted: true, initialFailureReason: first.reason };
}
