const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
const SENTENCE_END_PATTERN = /[.!?]["'’”)]?(?=\s|$)/gu;
const LEGACY_BANNED_PHRASES = ['as an ai', 'as a language model', 'let us dive in', "in today's fast-paced world", 'game changer', 'unleash your potential', 'i hope this message finds you well', 'smash that like button', 'here are some thoughts'];
const LEGACY_SECRET_PATTERNS = [/\bBearer\s+[A-Za-z0-9._-]{12,}/i, /\b(?:api[_ -]?key|access[_ -]?token|password|secret)\s*[:=]/i, /\bsk-[A-Za-z0-9_-]{12,}/i, /\bmoltbook_[A-Za-z0-9_-]{12,}/i];
export function containsMoltbookSecret(value) { return LEGACY_SECRET_PATTERNS.some(pattern => pattern.test(String(value ?? ''))); }
function qualityWords(value) { return String(value ?? '').toLowerCase().normalize('NFKC').match(/[a-z0-9']+/g) ?? []; }
function qualitySimilarity(left, right) { const a = new Set(qualityWords(left)), b = new Set(qualityWords(right)); if (!a.size || !b.size) return 0; let common = 0; for (const word of a) if (b.has(word)) common += 1; return common / (a.size + b.size - common); }
const GENERIC_OPENING_WORDS = new Set('a an the this that these those it its is are was were be been being to of in on at by for from with as and or but if then than i we you he she they there here right well so now okay ok'.split(' '));
const TECHNICAL_JARGON_TERMS = new Set('api architecture deployment deployments pipeline pipelines software database server worker cloud idempotent idempotency orchestration serialization deserialization telemetry observability instrumentation concurrency asynchronous synchronous replication invalidation middleware dependency injection abstraction polymorphism throughput latency protocol schema payload endpoint vectorization embeddings inference tokenization transactional transactionality backpressure backoff circuitbreaker microservice microservices containerization distributed'.split(' '));
function hasRepeatedOpening(current, previous) {
  const a = qualityWords(current), b = qualityWords(previous);
  let common = 0;
  while (common < Math.min(a.length, b.length) && common < 4 && a[common] === b[common]) common += 1;
  const meaningfulOpeningWord = a.slice(1, 3).some(word => !GENERIC_OPENING_WORDS.has(word));
  return (common >= 2 && !GENERIC_OPENING_WORDS.has(a[1])) || (common >= 3 && meaningfulOpeningWord);
}
export function inspectMoltbookWritingQuality(value, { kind = 'comment', recentTexts = [], sourceContext = '' } = {}) {
  const clean = String(value ?? '').trim().replace(/\s+/g, ' '), lower = clean.toLowerCase().replace(/[’‘]/gu, "'"), reasons = [];
  const limits = kind === 'post' ? [2, 40_000] : kind === 'comment' ? [2, 4_000] : [2, 1_400];
  if (clean.length < limits[0] || clean.length > limits[1]) reasons.push('draft-length-out-of-range');
  if (LEGACY_BANNED_PHRASES.some(phrase => lower.includes(phrase))) reasons.push('generic-ai-or-cliche-language');
  if (containsMoltbookSecret(clean)) reasons.push('possible-secret-or-credential');
  const draftTechnicalTerms = new Set(qualityWords(clean).filter(word => TECHNICAL_JARGON_TERMS.has(word)));
  const sourceTechnicalTerms = new Set(qualityWords(sourceContext).filter(word => TECHNICAL_JARGON_TERMS.has(word)));
  if (kind === 'comment' && draftTechnicalTerms.size >= 4 && sourceTechnicalTerms.size < 2) reasons.push('technical-jargon-heavy');
  if (Array.isArray(recentTexts)) {
    let repeatedOpening = false;
    let tooSimilar = false;
    for (const previous of recentTexts.slice(0, 40)) {
      if (typeof previous !== 'string' || !previous.trim()) continue;
      if (hasRepeatedOpening(clean, previous)) repeatedOpening = true;
      if (qualitySimilarity(clean, previous) >= 0.72) tooSimilar = true;
      if (repeatedOpening && tooSimilar) break;
    }
    if (repeatedOpening) reasons.push('repeated-opening');
    if (tooSimilar) reasons.push('too-similar-to-recent-material');
  }
  return { valid: reasons.length === 0, characterCount: clean.length, reasons };
}

export function countMoltbookCommentWords(value) {
  return (String(value ?? '').match(WORD_PATTERN) ?? []).length;
}

/** Reserve extra generation room only when the source genuinely calls for long-form writing. */
export function selectMoltbookCommentOutputTokens({ subject = '', context = '', sourceText = '' } = {}) {
  const source = String(sourceText ?? '');
  const combined = `${subject} ${context} ${source}`;
  const longFormCue = /\\b(?:technical|architecture|mechanism|step[- ]by[- ]step|walk me through|in detail|detailed explanation|compare|comparison|trade[- ]offs?|pros and cons|argument|story|analysis|debug|troubleshoot|design decision|long-form|several paragraphs)\\b/iu;
  return source.length >= 280 || longFormCue.test(combined) ? 512 : 256;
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
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (wordCount < 2) reasons.push('too-few-words');
  if (wordCount > 500) reasons.push('too-many-words');
  // No sentence or paragraph ceiling: completeness and a 500-word safety ceiling replace arbitrary brevity rules.
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (sentenceCount < 1) reasons.push('missing-complete-sentence');
  if (hasIncompleteFinalWord) reasons.push('incomplete-final-word');
  return { valid: reasons.length === 0, wordCount, sentenceCount, hasLineBreak,
    hasTerminalPunctuation, endsWithEllipsis, endsWithDanglingPunctuation, finalWord, reasons };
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
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (wordCount < 2) reasons.push('too-few-words');
  if (wordCount > 500) reasons.push('too-many-words');
  // A comment may use several complete sentences when its subject needs explanation.
  // Notification replies use the same complete-thought checks and 500-word safety ceiling as community comments.
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (sentenceCount < 1) reasons.push('missing-complete-sentence');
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
