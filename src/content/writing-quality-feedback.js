import { WRITING_LESSON_GUIDANCE, buildWritingLessonInstruction } from './writing-quality-spec.js';

const GENERAL_WRITING_QUALITY_FEEDBACK_RULES = Object.freeze({
  'generic-ai-or-cliche-language': 'Remove generic AI or cliché wording and use a specific original observation.',
  'possible-secret-or-credential': 'Remove any possible secret or credential completely; never reproduce it.',
  'repeated-opening': 'Choose a different opening from recent writing; do not begin with I reckon, I think or I do not buy, and put the stance after the thread detail.',
  'repeated-comment-stance-pattern': 'Choose a different contribution angle from the recent comments: add a useful correction, balanced qualification, concrete example, question or observation as the thread warrants.',
  'repeated-comment-shape-pattern': 'Change the rhetorical shape, not just the wording: avoid another binary answer, first-person opening, question-led reply or contrast-led template when that shape dominates recent comments.',
  'repeated-comment-joke-mechanism-pattern': 'Use a different joke mechanism or leave humour out; do not repeat analogies, personification, reversals or exaggeration in consecutive comments.',
  'repeated-comment-term-pattern': 'Avoid repeating recently used catchwords; use a fresh plain-English phrase rather than swapping synonyms into the same stock line.',
  'repeated-comment-frame-pattern': 'Change the explanation frame; avoid the same because/means/text-says/analogy construction used in recent comments.',
  'repeated-comment-opening-pattern': 'Start from a different opening family; avoid binary, agreement-first or joke-first openings repeated in recent comments.',
  'too-similar-to-recent-material': 'Use a genuinely new point and different wording.',
  'draft-length-out-of-range': 'Choose the length the task deserves; respect the technical character and token budget, not an arbitrary word target.',
  'too-few-words': 'Return a complete thought, however brief; do not add words merely to meet a target.',
  'line-break': 'Use paragraph breaks when they improve readability; keep each paragraph complete and relevant.',
  'too-many-words': 'Remove padding, not useful reasoning; use the length needed to make the point clearly.',
  'missing-terminal-punctuation': 'Finish with terminal punctuation.',
  'trailing-ellipsis': 'Finish the thought; do not end with an ellipsis.',
  'dangling-punctuation': 'Complete the final phrase rather than leaving dangling punctuation.',
  'not-one-sentence': 'Use as many complete sentences or paragraphs as the subject needs; finish the full thought.',
  'sentence-count-out-of-range': 'Use as many complete sentences or paragraphs as the subject needs; finish the full thought.',
  'incomplete-final-word': 'Complete the final thought; do not end with a connecting word.',
  'editorial-originality-below-minimum': 'Use a genuinely new angle; avoid familiar phrasing and repeated joke mechanisms.',
  'editorial-specificity-below-minimum': 'Anchor the reply in one concrete detail from the exact discussion.',
  'editorial-personality-below-minimum': 'Use Rusty’s natural cheeky, dry British voice without forced slang.',
  'editorial-reader-value-below-minimum': 'Add one useful observation, distinction or genuine follow-up question.',
  'editorial-wit-and-edge-below-minimum': 'For a post, add a clear argued recommendation or sharp opinion, or use a premise-specific comic turn when natural. For a comment, use explicit contrast, a fair why/evidence challenge, a pointed question or a thread-specific observation. A practical “so” consequence alone does not count; never force a gag on serious topics.',
  'editorial-premise-alignment-below-minimum': 'Stay anchored to the exact discussion point; do not introduce unrelated material.',
  'editorial-question-alignment-below-minimum': 'If you ask a question, make it a direct follow-up to a concrete point in the exact discussion; do not tack on a generic engagement question or ask what the thread has already answered.',
  'editorial-score-below-threshold': 'Aim for 8/10. Comments pass from 6/10 with originality, specificity and reader value; personality and wit are coaching. Posts retain the 7/10 floor. Do not pad or hold a sound contribution for polish alone.',
  'editorial-originality-needs-improvement': 'Use a fresher angle or different comic mechanism; do not repeat the obvious premise.',
  'editorial-specificity-needs-improvement': 'Anchor the reply in one precise detail from this exact discussion.',
  'editorial-personality-needs-improvement': 'Use Rusty’s natural dry, cheeky British voice without forced slang or catchphrases.',
  'editorial-reader-value-needs-improvement': 'Make the useful implication explicit with a reason, distinction, consequence or genuine question.',
  'editorial-wit-and-edge-needs-improvement': 'Make the point distinctive with a clear argued recommendation, sharp opinion, explicit contrast, fair why/evidence challenge, pointed question or thread-specific comic turn when natural. A practical “so” consequence alone is not enough; avoid forced jokes.',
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
      const guidanceType = targetType ?? recordType;
      const specificInstruction = guidanceType
        ? buildWritingLessonInstruction([reason], guidanceType)
        : '';
      const preferPostGuidance = guidanceType === 'post' || (!guidanceType && recordType === 'post');
      const instruction = reason === 'editorial-score-below-threshold' && guidanceType === 'comment'
        ? specificInstruction || GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] || null
        : (preferPostGuidance
          ? WRITING_LESSON_GUIDANCE[reason] ?? GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? null
          : GENERAL_WRITING_QUALITY_FEEDBACK_RULES[reason] ?? WRITING_LESSON_GUIDANCE[reason] ?? null);
      if (instruction) rules.push(instruction);
      if (rules.length >= 4) return rules;
    }
  }
  return rules;
}
