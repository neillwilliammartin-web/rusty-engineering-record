import { WRITING_LESSON_GUIDANCE } from './writing-quality-spec.js';

const GENERAL_WRITING_QUALITY_FEEDBACK_RULES = Object.freeze({
  'generic-ai-or-cliche-language': 'Remove generic AI or cliché wording and use a specific original observation.',
  'possible-secret-or-credential': 'Remove any possible secret or credential completely; never reproduce it.',
  'repeated-opening': 'Choose a different opening from recent writing.',
  'too-similar-to-recent-material': 'Use a genuinely new point and different wording.',
  'draft-length-out-of-range': 'Choose the length and structure the subject warrants, within the broad safety limits; never pad or truncate useful detail.',
  'too-few-words': 'Write a complete, worthwhile thought; do not return a fragment.',
  'line-break': 'Use paragraph breaks when they make a substantive response easier to read.',
  'too-many-words': 'Stay within the 500-word comment or 6,000-word post safety ceiling; these are limits, not targets.',
  'missing-terminal-punctuation': 'Finish with terminal punctuation.',
  'trailing-ellipsis': 'Finish the thought; do not end with an ellipsis.',
  'dangling-punctuation': 'Complete the final phrase rather than leaving dangling punctuation.',
  'not-one-sentence': 'Use as many complete sentences and paragraphs as the subject and useful contribution need.',
  'sentence-count-out-of-range': 'Choose a natural sentence count and paragraph structure for the subject; finish every thought.',
  'incomplete-final-word': 'Complete the final thought; do not end with a connecting word.',
  'editorial-originality-below-minimum': 'Use a genuinely new angle; avoid familiar phrasing and repeated joke mechanisms.',
  'editorial-specificity-below-minimum': 'Anchor the reply in one concrete detail from the exact discussion.',
  'editorial-personality-below-minimum': 'Use Rusty’s natural cheeky, dry British voice without forced slang.',
  'editorial-reader-value-below-minimum': 'Add one useful observation, distinction or genuine follow-up question.',
  'editorial-wit-and-edge-below-minimum': 'Use a distinctive, thread-specific observation, dry turn or fair challenge when it fits; never force a joke.',
  'editorial-premise-alignment-below-minimum': 'Stay anchored to the exact discussion point; do not introduce unrelated material.',
  'editorial-score-below-threshold': 'Meet the 8/10 acceptance floor and improve every failed category without padding or truncating useful detail.',
  'editorial-originality-needs-improvement': 'Use a fresher angle or different comic mechanism; do not repeat the obvious premise.',
  'editorial-specificity-needs-improvement': 'Anchor the reply in one precise detail from this exact discussion.',
  'editorial-personality-needs-improvement': 'Use Rusty’s natural dry, cheeky British voice without forced slang or catchphrases.',
  'editorial-reader-value-needs-improvement': 'Make the useful implication explicit with a reason, distinction, consequence or genuine question.',
  'editorial-wit-and-edge-needs-improvement': 'Make the point distinctive with a dry observation or fair challenge when it fits; avoid forced jokes.',
  'recommendation-incomplete': 'Include all six required recommendation sections and meet the minimum evidence length.'
});

const NON_PROMPTABLE_WRITING_LESSON_REASONS = new Set([
  'draft must be an object',
  'card ID is missing',
  'draft ID is missing',
  'post has no approved idea seed',
  'post content hash does not match its text'
]);

export function buildWritingQualityFeedbackRules(lessons = [], contentType = null) {
  const targetType = contentType === 'post' ? 'post'
    : ['comment', 'reply'].includes(contentType) ? 'comment' : null;
  const seen = new Set();
  const rules = [];
  for (const item of Array.isArray(lessons) ? lessons : []) {
    const recordType = ['post', 'comment'].includes(item?.contentType) ? item.contentType : null;
    if (targetType && recordType && recordType !== targetType) continue;
    for (const reason of Array.isArray(item?.diagnosticReasons) ? item.diagnosticReasons : []) {
      if (typeof reason !== 'string' || seen.has(reason)) continue;
      seen.add(reason);
      if (NON_PROMPTABLE_WRITING_LESSON_REASONS.has(reason)) continue;
      const preferPostGuidance = targetType === 'post' || (!targetType && recordType === 'post');
      const instruction = preferPostGuidance
        ? WRITING_LESSON_GUIDANCE[reason] ?? GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? null
        : GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? WRITING_LESSON_GUIDANCE[reason] ?? null;
      if (instruction) rules.push(instruction);
      if (rules.length >= 4) return rules;
    }
  }
  return rules;
}
