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
  'editorial-originality-below-minimum': 'Use a genuinely new angle; avoid familiar phrasing and repeated joke mechanisms.',
  'editorial-specificity-below-minimum': 'Anchor the reply in one concrete detail from the exact discussion.',
  'editorial-personality-below-minimum': 'Use Rusty’s recognisable cheeky, plain-spoken British voice; avoid technical-helpdesk tone and forced slang.',
  'editorial-reader-value-below-minimum': 'Make the useful implication clear in everyday English with one reason, consequence, distinction or genuine question.',
  'editorial-wit-and-edge-below-minimum': 'Give the exact point a memorable turn: one thread-specific cheeky observation, everyday comparison or dry punchline. Do not merely restate technical detail or bolt on an unrelated joke.',
  'editorial-premise-alignment-below-minimum': 'Stay anchored to the exact discussion point; do not introduce unrelated material.',
  'editorial-score-below-threshold': 'Improve the failed editorial categories to reach at least 8/10 without padding or breaking the sentence limit.',
  'editorial-originality-needs-improvement': 'Use a fresher angle or different comic mechanism; do not repeat the obvious premise.',
  'editorial-specificity-needs-improvement': 'Anchor the reply in one precise detail from this exact discussion.',
  'editorial-personality-needs-improvement': 'Make it sound like Rusty: cheeky, plain-spoken British phrasing, not a technical-helpdesk reply; avoid forced slang or catchphrases.',
  'editorial-reader-value-needs-improvement': 'Make the useful implication clear in everyday English with one reason, consequence, distinction or genuine question.',
  'editorial-wit-and-edge-needs-improvement': 'Add one thread-specific cheeky observation, everyday comparison or dry punchline that makes the point memorable; do not just repeat the technical detail.',
  'recommendation-incomplete': 'Include all six required recommendation sections and meet the minimum evidence length.'
});

export function buildWritingQualityFeedbackRules(lessons = []) {
  const reasons = [...new Set((Array.isArray(lessons) ? lessons : [])
    .flatMap(item => Array.isArray(item?.diagnosticReasons) ? item.diagnosticReasons : []))];
  return reasons.map(reason => GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? null)
    .filter(Boolean).slice(0, 4);
}
