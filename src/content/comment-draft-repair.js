import { buildWritingQualityFeedbackRules } from './writing-quality-feedback.js';

const REPAIRABLE_REASONS = new Set([
  'generic-ai-or-cliche-language',
  'repeated-opening',
  'too-similar-to-recent-material',
  'draft-length-out-of-range',
  'too-few-words',
  'line-break',
  'too-many-words',
  'missing-terminal-punctuation',
  'trailing-ellipsis',
  'dangling-punctuation',
  'not-one-sentence',
  'sentence-count-out-of-range',
  'incomplete-final-word'
]);

/**
 * Make one bounded correction attempt for a content/format QA rejection.
 * Provider errors, refusals, truncation, empty output and possible secrets are
 * not retried here. Each inference still goes through the normal Neuron ledger.
 */
export async function draftCommentWithOneRepair(draft, input) {
  if (typeof draft !== 'function') throw new TypeError('draft function is required');
  const first = await draft(input);
  const reasons = [...new Set((Array.isArray(first?.draftDiagnostics?.reasons)
    ? first.draftDiagnostics.reasons : []).filter(reason => typeof reason === 'string'))].slice(0, 8);
  const repairable = first?.accepted !== true &&
    reasons.length > 0 &&
    !reasons.includes('possible-secret-or-credential') &&
    reasons.some(reason => REPAIRABLE_REASONS.has(reason));

  if (!repairable) {
    return { ...first, draftAttempts: 1, repairAttempted: false };
  }

  const feedback = buildWritingQualityFeedbackRules([{ diagnosticReasons: reasons }]);
  const previousInstruction = typeof input?.writingBrief?.instruction === 'string'
    ? input.writingBrief.instruction : '';
  const retryInput = {
    ...input,
    writingBrief: {
      ...(input?.writingBrief ?? {}),
      instruction: [
        previousInstruction,
        `The previous draft failed automated checks for: ${reasons.join(', ')}.`,
        'This is the one permitted correction. Write one complete, original sentence of 4–25 words, correct every listed issue, and return only the finished sentence.'
      ].filter(Boolean).join(' '),
      rules: [
        ...(Array.isArray(input?.writingBrief?.rules) ? input.writingBrief.rules : []),
        ...feedback
      ].slice(0, 10)
    }
  };
  const second = await draft(retryInput);
  return {
    ...second,
    draftAttempts: 2,
    repairAttempted: true,
    previousDraftDiagnostics: { reasons }
  };
}
