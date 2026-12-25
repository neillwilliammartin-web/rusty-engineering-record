const RETRYABLE_COMMENT_DRAFT_REASONS = new Set([
  'ai-response-empty',
  'ai-response-output-limited',
  'comment-too-long',
  'comment-incomplete-or-unpunctuated',
  'notification-reply-incomplete-or-too-long',
  'writing-quality-rejected'
]);

const MAX_COMMENT_DRAFT_REPAIRS = 2;

function diagnostics(result) {
  return Array.isArray(result?.draftDiagnostics?.reasons)
    ? [...new Set(result.draftDiagnostics.reasons.filter(value => typeof value === 'string'))]
    : [];
}

/**
 * Two bounded repairs (three total generations) for transient or editorial
 * comment-draft failures. Every generation uses the supplied accounted writer.
 * Skips, refusals, budget denials, credential detections and uncertain provider
 * errors are never blindly repeated.
 */
export async function draftCommentWithOneRepair(draft, input, { feedbackRules = () => [] } = {}) {
  if (typeof draft !== 'function') throw new TypeError('comment draft writer is required');
  let result = await draft(input);
  const initialFailureReason = result?.reason ?? null;
  let repairAttempts = 0;
  let currentInput = input;

  while (repairAttempts < MAX_COMMENT_DRAFT_REPAIRS &&
      result?.accepted !== true &&
      RETRYABLE_COMMENT_DRAFT_REASONS.has(result?.reason)) {
    const reasons = diagnostics(result);
    // Never repeat a draft that tripped the credential detector.
    if (reasons.includes('possible-secret-or-credential')) break;

    const feedback = feedbackRules(reasons);
    const fallback = result.reason === 'ai-response-output-limited'
      ? 'Remove padding or unnecessary detail while preserving the complete useful response and the length the subject requires.'
      : result.reason === 'ai-response-empty'
        ? 'The previous generation returned no usable text; return a complete original response with all necessary sentences and a clean ending.'
        : 'Correct the identified format or quality issue without adding a preamble; preserve the response length and structure the subject requires.';
    const rejectedDraft = typeof result?.text === 'string' ? result.text.trim() : '';
    const previousBrief = currentInput.writingBrief ?? input.writingBrief ?? {};
    const retryNumber = repairAttempts + 1;
    const retryBrief = {
      ...previousBrief,
      ...(rejectedDraft ? { draftToRepair: rejectedDraft.slice(0, 1_200) } : {}),
      rules: [
        ...(Array.isArray(previousBrief.rules) ? previousBrief.rules : []).slice(0, 6),
        ...feedback.slice(0, 4),
        `This is controlled repair attempt ${retryNumber} of ${MAX_COMMENT_DRAFT_REPAIRS}. Return only the finished reply.`
      ],
      instruction: [
        previousBrief.instruction,
        ...feedback,
        fallback,
        'Choose the length and structure from the actual subject and question; use multiple complete sentences or paragraphs when useful. No fixed word count or one-sentence rule. Finish every thought with a clean ending.'
      ].filter(value => typeof value === 'string' && value.trim()).join(' ')
    };
    const retryLimit = input.purpose === 'notification-reply' ? 80 : 144;
    const requested = Number.isFinite(input.maxOutputTokens) ? input.maxOutputTokens : 0;
    currentInput = {
      ...input,
      maxOutputTokens: Math.max(requested, retryLimit),
      writingBrief: retryBrief
    };
    repairAttempts += 1;
    result = await draft(currentInput);
  }

  if (result?.accepted === true) {
    return repairAttempts > 0
      ? { ...result, repairAttempted: true, repairAttempts }
      : result;
  }
  return repairAttempts > 0
    ? { ...result, repairAttempted: true, repairAttempts, initialFailureReason }
    : result;
}
