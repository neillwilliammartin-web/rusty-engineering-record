const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
const SENTENCE_END_PATTERN = /[.!?]["'’”)]?(?=\s|$)/gu;
const LEGACY_BANNED_PHRASES = ['as an ai', 'as a language model', 'let us dive in', "in today's fast-paced world", 'game changer', 'unleash your potential', 'i hope this message finds you well', 'smash that like button', 'here are some thoughts'];
const LEGACY_SECRET_PATTERNS = [/\bBearer\s+[A-Za-z0-9._-]{12,}/i, /\b(?:api[_ -]?key|access[_ -]?token|password|secret)\s*[:=]/i, /\bsk-[A-Za-z0-9_-]{12,}/i, /\bmoltbook_[A-Za-z0-9_-]{12,}/i];
export function containsMoltbookSecret(value) { return LEGACY_SECRET_PATTERNS.some(pattern => pattern.test(String(value ?? ''))); }
function qualityWords(value) { return String(value ?? '').toLowerCase().normalize('NFKC').match(/[a-z0-9']+/g) ?? []; }
function qualitySimilarity(left, right) { const a = new Set(qualityWords(left)), b = new Set(qualityWords(right)); if (!a.size || !b.size) return 0; let common = 0; for (const word of a) if (b.has(word)) common += 1; return common / (a.size + b.size - common); }
export function inspectMoltbookWritingQuality(value, { kind = 'comment', recentTexts = [] } = {}) {
  const clean = String(value ?? '').trim().replace(/\s+/g, ' '), lower = clean.toLowerCase().replace(/[’‘]/gu, "'"), reasons = [];
  const limits = kind === 'post' ? [80, 500] : kind === 'comment' ? [20, 500] : [60, 1400];
  if (clean.length < limits[0] || clean.length > limits[1]) reasons.push('draft-length-out-of-range');
  if (LEGACY_BANNED_PHRASES.some(phrase => lower.includes(phrase))) reasons.push('generic-ai-or-cliche-language');
  if (containsMoltbookSecret(clean)) reasons.push('possible-secret-or-credential');
  if (Array.isArray(recentTexts)) { const opening = qualityWords(clean).slice(0, 5).join(' '); for (const previous of recentTexts.slice(0, 40)) { if (typeof previous !== 'string' || !previous.trim()) continue; if (opening && opening === qualityWords(previous).slice(0, 5).join(' ')) { reasons.push('repeated-opening'); break; } if (qualitySimilarity(clean, previous) >= 0.72) { reasons.push('too-similar-to-recent-material'); break; } } }
  return { valid: reasons.length === 0, characterCount: clean.length, reasons };
}

export function countMoltbookCommentWords(value) {
  return (String(value ?? '').match(WORD_PATTERN) ?? []).length;
}

export function inspectMoltbookCommentDraft(value) {
  const text = String(value ?? '').trim();
  const wordCount = countMoltbookCommentWords(text);
  const hasLineBreak = /[\r\n]/u.test(text);
  const hasTerminalPunctuation = /[.!?]["'’”)]?$/u.test(text);
  const endsWithEllipsis = /(?:\.{2,}|…)["'’”)]?$/u.test(text);
  const endsWithDanglingPunctuation = /[,;:—–-]["'’”)]?$/u.test(text);
  const sentenceCount = [...text.matchAll(SENTENCE_END_PATTERN)].length;
  const finalClause = text.replace(/[.!?]["'’”)]?$/u, '').trim();
  const finalWord = finalClause.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?$/u)?.[0]?.toLowerCase() ?? null;
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (wordCount < 4) reasons.push('too-few-words');
  if (wordCount > 25) reasons.push('too-many-words');
  if (hasLineBreak) reasons.push('line-break');
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (sentenceCount !== 1) reasons.push('not-one-sentence');
  if (hasIncompleteFinalWord) reasons.push('incomplete-final-word');
  return { valid: reasons.length === 0, wordCount, sentenceCount, hasLineBreak,
    hasTerminalPunctuation, endsWithEllipsis, endsWithDanglingPunctuation, finalWord, reasons };
}

const COMMENT_GROUNDING_STOP_WORDS = new Set([
  'about','after','again','also','another','anyone','anything','because','before','being','between',
  'could','different','does','doing','each','even','every','first','from','good','great','here','how',
  'idea','ideas','interesting','just','last','like','many','maybe','might','more','most','much','nice',
  'other','people','person','point','probably','really','same','seems','should','someone','something',
  'still','stuff','thank','thanks','that','their','them','there','these','they','thing','think','this',
  'those','thread','through','today','under','useful','very','what','when','where','which','while',
  'with','would','your','you','song','songs','lyrics','conversation','draft','comment','reply','post'
]);

function commentGroundingTokens(value) {
  return qualityWords(value)
    .filter(token => token.length >= 4 && !COMMENT_GROUNDING_STOP_WORDS.has(token));
}

export function inspectMoltbookCommentGrounding(value, threadContext) {
  const comment = typeof value === 'string' ? value.trim() : '';
  const source = typeof threadContext === 'string' ? threadContext.trim() : '';
  const reasons = [];
  if (!source) reasons.push('comment-thread-context-missing');

  const references = comment.match(/\\b[A-Z][A-Z0-9]{1,}(?:[-_][A-Z0-9]{2,})+\\b/gu) ?? [];
  const ungroundedReferences = references.filter(reference => !source.includes(reference));
  if (ungroundedReferences.length) reasons.push('comment-contains-unanchored-reference');

  const sourceTokens = new Set(commentGroundingTokens(source));
  const matchedTokens = [...new Set(commentGroundingTokens(comment))]
    .filter(token => sourceTokens.has(token));
  if (matchedTokens.length < 2) reasons.push('comment-not-grounded-in-thread');

  return {
    valid: reasons.length === 0,
    reasons,
    matchedTokens: matchedTokens.slice(0, 8),
    ungroundedReferences: ungroundedReferences.slice(0, 5)
  };
}

export function isCompleteMoltbookCommentDraft(value) {
  return inspectMoltbookCommentDraft(value).valid;
}

export function inspectMoltbookNotificationReplyDraft(value) {
  const text = String(value ?? '').trim();
  const wordCount = countMoltbookCommentWords(text);
  const hasLineBreak = /[\r\n]/u.test(text);
  const hasTerminalPunctuation = /[.!?]["'’”)]?$/u.test(text);
  const endsWithEllipsis = /(?:\.{2,}|…)["'’”)]?$/u.test(text);
  const endsWithDanglingPunctuation = /[,:;—–-]["'’”)]?$/u.test(text);
  const sentenceCount = [...text.matchAll(SENTENCE_END_PATTERN)].length;
  const finalClause = text.replace(/[.!?]["'’”)]?$/u, '').trim();
  const finalWord = finalClause.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?$/u)?.[0]?.toLowerCase() ?? null;
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (wordCount < 4) reasons.push('too-few-words');
  if (wordCount > 25) reasons.push('too-many-words');
  if (hasLineBreak) reasons.push('line-break');
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (sentenceCount !== 1) reasons.push('not-one-sentence');
  if (hasIncompleteFinalWord) reasons.push('incomplete-final-word');
  return {
    valid: reasons.length === 0,
    wordCount,
    sentenceCount,
    hasLineBreak,
    hasTerminalPunctuation,
    endsWithEllipsis,
    endsWithDanglingPunctuation,
    finalWord,
    reasons
  };
}

export function isCompleteMoltbookNotificationReplyDraft(value) {
  return inspectMoltbookNotificationReplyDraft(value).valid;
}
