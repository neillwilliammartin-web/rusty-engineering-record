const GENERAL_WRITING_QUALITY_FEEDBACK_RULES = Object.freeze({
  'generic-ai-or-cliche-language': 'Remove generic AI or cliché wording and use a specific original observation.',
  'possible-secret-or-credential': 'Remove any possible secret or credential completely; never reproduce it.',
  'repeated-opening': 'Choose a different opening from recent writing.',
  'too-similar-to-recent-material': 'Use a genuinely new point and different wording.',
  'draft-length-out-of-range': 'Stay within the character and word limits for the current writing task.',
  'too-few-words': 'Meet the minimum word count required for the current writing task.',
  'line-break': 'Write a single clean paragraph without line breaks.',
  'too-many-words': 'Stay within the word limit for the current writing task; avoid padding.',
  'missing-terminal-punctuation': 'Finish with terminal punctuation.',
  'trailing-ellipsis': 'Finish the thought; do not end with an ellipsis.',
  'dangling-punctuation': 'Complete the final phrase rather than leaving dangling punctuation.',
  'not-one-sentence': 'Use the sentence structure required for this task: one sentence for short replies, 2–4 for longer comments.',
  'sentence-count-out-of-range': 'Use 2–4 complete sentences for longer comments, without adding filler.',
  'incomplete-final-word': 'Complete the final thought; do not end with a connecting word.',
  'recommendation-incomplete': 'Include all six required recommendation sections and meet the minimum evidence length.'
});

export function buildWritingQualityFeedbackRules(lessons = []) {
  const reasons = [...new Set((Array.isArray(lessons) ? lessons : [])
    .flatMap(item => Array.isArray(item?.diagnosticReasons) ? item.diagnosticReasons : []))];
  return reasons.map(reason => GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? null)
    .filter(Boolean).slice(0, 2);
}
