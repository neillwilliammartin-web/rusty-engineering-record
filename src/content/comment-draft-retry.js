const RETRYABLE_COMMENT_DRAFT_REASONS = new Set([
  'ai-response-empty',
  'ai-response-output-limited',
  'comment-too-long',
  'comment-incomplete-or-unpunctuated',
  'notification-reply-incomplete-or-too-long',
  'writing-quality-rejected'
]);

/**
 * Up to two bounded repairs for transient or editorial comment-draft failures.
 * Each call goes through the supplied accounted writer, so every generation
 * reserves and settles usage independently. Skips, refusals, budget denials and
 * uncertain provider errors are never blindly repeated.
 */
export async function draftCommentWithOneRepair(draft, input, { feedbackRules = () => [], maxRepairs = 2 } = {}) {
  if (typeof draft !== 'function') throw new TypeError('comment draft writer is required');
  const repairLimit = Number.isInteger(maxRepairs) ? Math.max(0, Math.min(2, maxRepairs)) : 2;
  let current = await draft(input);
  const initialFailureReason = current?.reason ?? null;
  let repairAttempts = 0;
  let previousText = '';

  while (current?.accepted !== true &&
      repairAttempts < repairLimit &&
      RETRYABLE_COMMENT_DRAFT_REASONS.has(current?.reason)) {
    const reasons = Array.isArray(current?.draftDiagnostics?.reasons)
      ? [...new Set(current.draftDiagnostics.reasons.filter(value => typeof value === 'string'))]
      : [];
    // Never repeat a draft that tripped the credential detector.
    if (reasons.includes('possible-secret-or-credential')) break;

    const feedback = feedbackRules(reasons);
    const fallback = current.reason === 'ai-response-output-limited'
      ? 'Remove padding or unnecessary detail while preserving the complete useful response and the length the subject requires.'
      : current.reason === 'ai-response-empty'
        ? 'The previous generation returned no usable text; return a complete original response with all necessary sentences and a clean ending.'
        : 'Correct the identified format or quality issue without adding a preamble; preserve the response length and structure the subject requires.';
    previousText = typeof current.text === 'string' ? current.text.trim() : previousText;
    const retryBrief = {
      ...(input.writingBrief ?? {}),
      ...(previousText ? { draftToRepair: previousText.slice(0, 1_200) } : {}),
      rules: [
        ...(Array.isArray(input.writingBrief?.rules) ? input.writingBrief.rules : []).slice(0, 6),
        ...feedback.slice(0, 4),
        `This is controlled repair attempt ${repairAttempts + 1} of ${repairLimit}. Return only the finished reply.`
      ],
      instruction: [input.writingBrief?.instruction, ...feedback, fallback,
        'Choose the length and structure from the actual subject and question; use multiple complete sentences or paragraphs when useful. No fixed word count or one-sentence rule. Finish every thought with a clean ending.']
        .filter(value => typeof value === 'string' && value.trim()).join(' ')
    };
    const retryLimit = input.purpose === 'notification-reply' ? 80 : 144;
    const requested = Number.isFinite(input.maxOutputTokens) ? input.maxOutputTokens : 0;
    current = await draft({
      ...input,
      maxOutputTokens: Math.max(requested, retryLimit),
      writingBrief: retryBrief
    });
    repairAttempts += 1;
  }

  return repairAttempts > 0
    ? (current?.accepted === true
        ? { ...current, repairAttempted: true, repairAttempts }
        : { ...current, repairAttempted: true, repairAttempts, initialFailureReason })
    : current;
}
