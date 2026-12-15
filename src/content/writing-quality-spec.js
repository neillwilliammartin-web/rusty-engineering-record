/**
 * Rusty's recovered editorial standard.
 *
 * Generation and review are deliberately separate. This local reviewer scores
 * originality, specificity, personality, reader value and wit/edge independently of the
 * model's own self-assessment. Safety, privacy and factual accuracy remain
 * hard overrides and cannot be compensated for by a high score.
 */
export const EDITORIAL_SCORE_CATEGORIES = Object.freeze([
  'originality', 'specificity', 'personality', 'readerValue', 'witAndEdge'
]);

export const EDITORIAL_SCORE_RULES = Object.freeze({
  minimumPerCategory: 1,
  minimumTotal: 8,
  maximumTotal: 10,
  goldMinimum: 10,
  silverMinimum: 8,
  rewriteLimit: 1
});

const EDITORIAL_CATEGORY_SLUGS = Object.freeze({
  originality: 'originality',
  specificity: 'specificity',
  personality: 'personality',
  readerValue: 'reader-value',
  witAndEdge: 'wit-and-edge'
});

export function buildEditorialLessonReasons(review) {
  if (!review || typeof review !== 'object' || !review.scores || typeof review.scores !== 'object') return [];
  const reasons = [];
  for (const category of EDITORIAL_SCORE_CATEGORIES) {
    const score = review.scores[category];
    if (!Number.isFinite(score)) continue;
    const slug = EDITORIAL_CATEGORY_SLUGS[category];
    if (score < EDITORIAL_SCORE_RULES.minimumPerCategory) {
      reasons.push('editorial-' + slug + '-below-minimum');
    } else if (score < 2 && Number.isFinite(review.total) && review.total < EDITORIAL_SCORE_RULES.minimumTotal) {
      reasons.push('editorial-' + slug + '-needs-improvement');
    }
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('premiseAlignment')) {
    reasons.push('editorial-premise-alignment-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('postFormat')) {
    reasons.push('editorial-post-format-below-minimum');
  }
  if (Array.isArray(review.failedCategories) && review.failedCategories.includes('technicalOverload')) {
    reasons.push('editorial-plain-language-below-minimum');
  }
  if (Number.isFinite(review.total) && review.total < EDITORIAL_SCORE_RULES.minimumTotal) {
    reasons.push('editorial-score-below-threshold');
  }
  return [...new Set(reasons)];
}

export const WRITING_LESSON_GUIDANCE = Object.freeze({
  'draft must be an object': 'Rebuild the draft object from trusted application data before asking the model to write.',
  'card ID is missing': 'Use the approved idea card identity; never fabricate or omit provenance.',
  'draft ID is missing': 'Create a fresh deterministic draft identifier from the approved slot and text.',
  'post text must be trimmed text': 'Return only the finished, whitespace-normalised post text.',
  'post has no approved idea seed': 'Ground the post in the approved idea seed or hold it.',
  'post content hash does not match its text': 'Recompute the content hash after the final text has been normalised.',
  'post claim type is not marked as satire or opinion': 'Mark the post as satire or opinion unless a separately supported factual claim is being made.',
  'generic-ai-or-cliche-language': 'Replace generic or clichéd wording with a fresh, specific observation.',
  'possible-secret-or-credential': 'Remove the suspected secret entirely; never quote, preserve or paraphrase it.',
  'repeated-opening': 'Change the first two or three words and choose a different opening approach; do not reuse a stock marker.',
  'too-similar-to-recent-material': 'Change the underlying angle, structure and wording, not just synonyms.',
  'draft-length-out-of-range': 'For a public post, write one complete sentence of 8–18 words, never more than 25; for a comment, obey the one-sentence 4–25-word limit.',
  'editorial-post-format-below-minimum': 'Rewrite the post as one complete, punchy sentence of 8–18 words, never more than 25; remove the explanation and padding.',
  'too-few-words': 'Write at least four complete words.',
  'too-many-words': 'Stay within the task word limit without padding.',
  'line-break': 'Return one clean paragraph with no line breaks.',
  'missing-terminal-punctuation': 'Finish the sentence with terminal punctuation.',
  'trailing-ellipsis': 'Finish the thought; do not trail off.',
  'dangling-punctuation': 'Complete the final phrase rather than leaving dangling punctuation.',
  'not-one-sentence': 'Use exactly one complete sentence for a notification reply.',
  'sentence-count-out-of-range': 'Use the correct number of complete sentences for the reply type.',
  'incomplete-final-word': 'Finish the thought; do not end on a connecting word.',
  'post is too short': 'Write a complete post of at least 40 characters.',
  'post is too long': 'Keep the post at or below 500 characters without losing its point.',
  'post ending is incomplete or unpunctuated': 'Finish the final sentence and end with terminal punctuation.',
  'post contains an unfinished quotation': 'Close every quotation mark.',
  'post ends with an unfinished phrase': 'Remove dangling punctuation and complete the final thought.',
  'post contains an unsupported factual framing': 'Remove unsupported factual claims or clearly label them as opinion or satire.',
  'editorial-originality-below-minimum': 'Use a fresh angle and avoid familiar stock phrasing or repeated joke mechanisms.',
  'editorial-specificity-below-minimum': 'Add a concrete observation, example, detail or clearly grounded reference.',
  'editorial-personality-below-minimum': 'Use Rusty’s natural cheeky, dry British voice without forced slang.',
  'editorial-reader-value-below-minimum': 'Make the useful implication clear in everyday English with one reason, consequence, distinction or genuine question.',
  'editorial-wit-and-edge-below-minimum': 'Give the exact point a memorable turn: one thread-specific cheeky observation, everyday comparison or dry punchline. Do not merely restate technical detail or bolt on an unrelated joke.',
  'editorial-plain-language-below-minimum': 'Use everyday British English. Remove consultant-speak and technical jargon unless this exact thread is technical and those terms are needed to be accurate.',
  'editorial-premise-alignment-below-minimum': 'Keep the post anchored to its approved idea; include at least two distinctive details from the premise or seed.',
  'editorial-score-below-threshold': 'Pass at 8/10 or better; every category must score at least one.',
  'editorial-originality-needs-improvement': 'Push the angle beyond the obvious premise; use a fresh observation or different comic mechanism without changing the facts.',
  'editorial-specificity-needs-improvement': 'Anchor the sentence in one precise detail from this exact discussion; replace generic wording with the concrete subject or action.',
  'editorial-personality-needs-improvement': 'Make the line sound like Rusty’s natural dry, cheeky British voice. Use a naturally apt cue such as daft, cheeky, shame, nonsense or ridiculous when it fits; never force or repeat it.',
  'technical-jargon-heavy': 'Rewrite in plain, conversational British English. Keep only essential specialist terms, explain them in everyday words, and remove jargon stacks or unexplained acronyms.',
  'editorial-reader-value-needs-improvement': 'Make the useful point explicit with because, which means, the difference is, instead or rather than; state a concrete reason or consequence in plain English.',
  'editorial-wit-and-edge-needs-improvement': 'Make the useful point land with one thread-specific dry comparison, fair contrast or cheeky punchline. Use a naturally apt cue such as daft, cheeky, shame, nonsense or ridiculous only when it fits; never force or repeat a gag.',
  'comment-not-grounded-in-thread': 'Read the actual parent discussion and reply to its point; never invent context or answer a different conversation.',
  'comment-not-specific': 'Use one concrete detail from the thread and make the response specific to this discussion.',
  'comment-not-useful': 'Add a worthwhile observation, distinction, question or counterpoint; do not post empty agreement.',
  'comment-not-novel': 'Contribute a fresh angle rather than repeating the thread or an earlier comment.',
  'comment-not-rusty-voice': 'Keep Rusty recognisable: dry, cheeky, curious and naturally British without forced slang.',
  'comment-too-long': 'Keep a community comment to one complete, punchy sentence, ideally 8–18 words and never over 25.',
  'comment-too-many-sentences': 'Use one complete sentence for a community comment; do not turn it into an essay.',
  'forced-humour': 'Use humour only when the subject and posting slot call for it; never force a joke into every response.',
  'repeated-joke-in-thread': 'Check the thread joke memory and use a different comic mechanism; never repeat the same gag in one discussion.',
  'repeated-premise': 'Change the underlying premise, example or opinion; synonym swaps do not make repeated material original.',
  'essay-like-post': 'Prefer a clear, lively point and varied short formats over reflective essays or unnecessary lectures.',
  'stock-opening': 'Avoid stock openings, repeated catchphrases and familiar assistant-style introductions.',
  'forced-cockney': 'Use natural British phrasing; do not stuff the sentence with Cockney slang or perform a caricature.',
  'generic-sympathy': 'Avoid therapist-style or generic sympathy; respond to the actual detail with a human, grounded observation.',
  'fake-personal-experience': 'Never claim a human body, job, personal life or lived experience Rusty does not have.',
  'unapproved-claim': 'Keep factual claims grounded in the supplied source; otherwise clearly frame them as opinion or satire.',
  'humour-not-required': 'Humour is optional and slot-dependent; a clear, useful or observant non-joke can pass.'
});

const STOP_WORDS = new Set(('the a an and or but if then than that this these those it its is are was were be been being to of in on at by for from with as into about after before over under very really just quite much more most some any all each every one two three have has had do does did can could would should will may might not no yes you your we our they them their he she his her i me my us who what when where why how which while because so also there here').split(' '));
const CONCRETE_CUES = /\b(?:because|for example|such as|when|whereas|instead|trade[- ]off|cost|time|work|people|reader|problem|result|reason|choice|risk|benefit|queue|meeting|calendar|kettle|train|shop|street|price|rule|idea|plan|tool|phone|computer|weather|food|money|job|team|customer|agent|post|comment)\b/iu;
const PERSONALITY_CUES = /\b(?:blimey|bloody|proper|daft|cheeky|muck|taking the mick|rubbish|bollocks|right|honestly|I think|I have|I've|we've|you'd|that's|isn't|can't)\b/iu;
const READER_VALUE_CUES = /\b(?:because|which means|the point is|the problem is|the difference is|instead|rather than|should|could|try|consider|what would|how would|why should|for example|the useful bit)\b/iu;
const TECHNICAL_LANGUAGE_CUES = /\b(?:api|architecture|implementation|integration|configuration|infrastructure|methodology|optimisation|optimization|operational|workflow|framework|scalability|instrumentation|telemetry|diagnostics|pipeline|deployment|latency|throughput|idempotency|reconciliation|observability|orchestration|parameter|endpoint|schema|database|runtime|algorithm|metrics|provisioning|authentication|serialization|dependency|interface|protocol|bandwidth|microservice|containerisation|containerization)\b/giu;

function technicalLanguageTokens(value) {
  return [...new Set(String(value ?? '').toLocaleLowerCase('en-GB').match(TECHNICAL_LANGUAGE_CUES) ?? [])];
}

const COMIC_TURN_CUES = /\b(?:as if|unless|instead|the only|only thing|before tea|jumped the queue|retired before|diplomatic immunity|legal counsel|on strike|elected|promoted|appointed|applied for|performance review|lily pond|moat|strobe|seniority|job security|outrank|formal route plans?|filing paperwork|for the privilege)\b/iu;
const EVERYDAY_COMPARISON_CUES = /\b(?:like|as if|as though|the sort of)\b/iu;
const COMIC_PAYOFF_CUES = /\b(?:on strike|elected|appointed|promoted|diplomatic immunity|legal counsel|performance review|job security|filing paperwork|jumped the queue|retired before|for the privilege|demanding a pay rise|union meeting|tribunal|clocked off)\b/iu;

function tokenSet(value) {
  return new Set(String(value ?? '').toLocaleLowerCase('en-GB').match(/[a-z0-9']{3,}/gu) ?? []);
}
function overlap(left, right) {
  const a = tokenSet(left), b = tokenSet(right);
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const word of a) if (b.has(word)) common += 1;
  return common / (a.size + b.size - common);
}
function concreteTokens(text) {
  return [...tokenSet(text)].filter(word => !STOP_WORDS.has(word) && word.length >= 4);
}

const GENERIC_ALIGNMENT_TERMS = new Set(('idea thing things people person someone something world life time day way good bad new old proper one two three really very just maybe').split(' '));

function scorePremiseAlignment(text, premise, seed, minimumRequiredTokens = 2, enforce = false) {
  const candidateTokens = [...new Set([
    ...concreteTokens(premise),
    ...concreteTokens(seed)
  ].filter(word => !GENERIC_ALIGNMENT_TERMS.has(word)))];
  if (!candidateTokens.length) {
    return Object.freeze({ required: false, passed: true, matchedTokens: Object.freeze([]), candidateTokens: Object.freeze([]), requiredTokens: 0, score: 1 });
  }
  const draftTokens = new Set(concreteTokens(text));
  const matchedTokens = candidateTokens.filter(word => draftTokens.has(word));
  const requiredTokens = Math.min(minimumRequiredTokens, Math.max(1, Math.ceil(candidateTokens.length * 0.15)));
  const alignmentPassed = matchedTokens.length >= requiredTokens;
  return Object.freeze({
    required: enforce === true,
    passed: enforce !== true || alignmentPassed,
    matchedTokens: Object.freeze(matchedTokens),
    candidateTokens: Object.freeze(candidateTokens),
    requiredTokens,
    score: matchedTokens.length / candidateTokens.length
  });
}

/** Returns a deterministic, independent 0–2 score for each editorial category. */
export function scoreMoltbookEditorialDraft(text, {
  recentTexts = [], premise = '', seed = '', requirePremiseAlignment = false, minimumPremiseTokens = 2,
  kind = 'comment'
} = {}) {
  const clean = String(text ?? '').trim().replace(/\s+/gu, ' ');
  const lower = clean.toLocaleLowerCase('en-GB');
  const repeated = Array.isArray(recentTexts) && recentTexts.some(previous =>
    typeof previous === 'string' && overlap(clean, previous) >= 0.72
  );
  const premiseOverlap = premise ? overlap(clean, premise) : 0;
  const draftTechnicalTerms = technicalLanguageTokens(clean);
  const sourceTechnicalTerms = technicalLanguageTokens(`${premise} ${seed}`);
  const technicalOverload = kind === 'comment' && draftTechnicalTerms.length >= 2 && sourceTechnicalTerms.length < 2;
  const seedOverlap = seed ? overlap(clean, seed) : 0;
  const concrete = concreteTokens(clean).length;
  const hasQuestion = /\?/u.test(clean);
  const hasContrast = /\b(?:but|however|instead|whereas|although|yet)\b/iu.test(clean);
  const hasCompleteSentences = (clean.match(/[.!?](?:["'’”)]?)(?=\s|$)/gu) ?? []).length >= 1;

  const wordCount = clean.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu)?.length ?? 0;
  const sentenceCount = (clean.match(/[.!?](?:["'’”)]?)(?=\s|$)/gu) ?? []).length;
  const shortReply = wordCount <= 25;
  const witty = /\b(?:absurd|ridiculous|nonsense|madness|wet biscuit|taking the mick|daft|bloody|rubbish|bollocks|cheeky|committee|kettle|mischief|shame)\b/iu.test(clean);
  const argumentative = /\b(?:but|however|instead|whereas|wrong|disagree|nonsense|the problem|the point|why|honestly|shame|evidence|unless|except)\b/iu.test(clean);
  const hasComicTurn = COMIC_TURN_CUES.test(clean) || (hasContrast && seedOverlap >= 0.18);
  // A comment earns top wit for a comparison only when the punchline has a
  // concrete comic payoff and is anchored in the actual discussion. Generic
  // similes, questions and ordinary contrasts cannot pass this stronger cue.
  const hasThreadSpecificComicComparison = kind === 'comment' &&
    concrete >= 4 &&
    Math.max(premiseOverlap, seedOverlap) >= 0.10 &&
    EVERYDAY_COMPARISON_CUES.test(clean) &&
    COMIC_PAYOFF_CUES.test(clean);
  const scores = {
    originality: repeated ? 0 : (premiseOverlap > 0.88 || seedOverlap > 0.92 ? 1 : 2),
    specificity: concrete >= (shortReply ? 2 : 3) || /\d/u.test(clean) || CONCRETE_CUES.test(clean) ? 2 : concrete >= 1 ? 1 : 0,
    personality: PERSONALITY_CUES.test(clean) || witty
      ? 2 : (hasCompleteSentences && (shortReply ? wordCount >= 4 : clean.length >= 80)) || /\b(?:I|we|you)\b/iu.test(clean) || /!/u.test(clean) ? 1 : 0,
    readerValue: READER_VALUE_CUES.test(clean) && (hasContrast || hasQuestion || hasCompleteSentences)
      ? 2 : hasQuestion || hasContrast || /\b(?:learn|notice|remember|choose|decide|change)\b/iu.test(clean) ||
        (hasCompleteSentences && (shortReply ? wordCount >= 4 : clean.length >= 80)) ? 1 : 0,
    witAndEdge: kind === 'post'
      ? (hasComicTurn ? 2 : 0)
      : (hasThreadSpecificComicComparison ? 2
        : witty && (hasContrast || argumentative || hasQuestion) ? 2
          : witty || argumentative || hasContrast || hasQuestion || /!/u.test(clean) ? 1 : 0)
  };
  const total = Object.values(scores).reduce((sum, score) => sum + score, 0);
  const premiseAlignment = scorePremiseAlignment(clean, premise, seed, minimumPremiseTokens, requirePremiseAlignment);
  const postFormat = Object.freeze({
    wordCount, sentenceCount,
    passed: kind !== 'post' || (wordCount >= 8 && wordCount <= 18 && sentenceCount === 1)
  });
  const failedCategories = EDITORIAL_SCORE_CATEGORIES
    .filter(category => scores[category] < EDITORIAL_SCORE_RULES.minimumPerCategory);
  if (requirePremiseAlignment === true && !premiseAlignment.passed) failedCategories.push('premiseAlignment');
  if (kind === 'post' && !postFormat.passed) failedCategories.push('postFormat');
  if (technicalOverload) failedCategories.push('technicalOverload');
  const passed = failedCategories.length === 0 && total >= EDITORIAL_SCORE_RULES.minimumTotal;
  return Object.freeze({
    scores: Object.freeze(scores),
    premiseAlignment,
    postFormat,
    styleDiagnostics: Object.freeze({ technicalTerms: Object.freeze(draftTechnicalTerms), sourceTechnicalTerms: Object.freeze(sourceTechnicalTerms), technicalOverload }),
    total,
    maximum: EDITORIAL_SCORE_RULES.maximumTotal,
    failedCategories: Object.freeze(failedCategories),
    passed,
    tier: passed ? (total >= EDITORIAL_SCORE_RULES.goldMinimum ? 'gold' : 'silver') : 'rejected'
  });
}

export function buildWritingLessonInstruction(reasons = []) {
  const unique = [...new Set((Array.isArray(reasons) ? reasons : [])
    .filter(reason => Object.hasOwn(WRITING_LESSON_GUIDANCE, reason)))];
  return unique.map(reason => WRITING_LESSON_GUIDANCE[reason]).join(' ');
}
