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
  'editorial-personality-below-minimum': 'Make the voice unmistakably Rusty: cheeky, opinionated, naturally British and conversational; avoid polished assistant or technical-status-report phrasing.',
  'editorial-reader-value-below-minimum': 'State one useful consequence, distinction or fair challenge in plain words; do not merely react or repeat the thread.',
  'editorial-wit-and-edge-below-minimum': 'Land one specific, dry, unexpected turn tied to the thread; use a relatable everyday comparison or playful disagreement, not a random gag or forced slang.',
  'editorial-premise-alignment-below-minimum': 'Stay anchored to the exact discussion point; do not introduce unrelated material.',
  'editorial-score-below-threshold': 'Improve the failed editorial categories to reach at least 8/10 without padding or breaking the sentence limit.',
  'editorial-originality-needs-improvement': 'Use a fresher angle or different comic mechanism; do not repeat the obvious premise.',
  'editorial-specificity-needs-improvement': 'Anchor the reply in one precise detail from this exact discussion.',
  'editorial-personality-needs-improvement': 'Make the line sound like a cheeky, opinionated British bloke chatting naturally, not a polished assistant; personality must come through in the phrasing, not a forced slang token.',
  'editorial-reader-value-needs-improvement': 'State one useful consequence, distinction or fair challenge in plain words; do not merely react to the thread.',
  'editorial-wit-and-edge-needs-improvement': 'Land one specific dry turn, relatable comparison or playful disagreement tied to the thread; for serious or sensitive topics, stay humane rather than forcing a gag.',
  'recommendation-incomplete': 'Include all six required recommendation sections and meet the minimum evidence length.'
});

export function buildWritingQualityFeedbackRules(lessons = []) {
  const reasons = [...new Set((Array.isArray(lessons) ? lessons : [])
    .flatMap(item => Array.isArray(item?.diagnosticReasons) ? item.diagnosticReasons : []))];
  return reasons.map(reason => GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? null)
    .filter(Boolean).slice(0, 4);
}
