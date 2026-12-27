import { MOLTBOOK_POST_BODY_MAX_CHARACTERS } from '../domain/moltbook-limits.js';

const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
const SENTENCE_END_PATTERN = /[.!?]["'’”)]?(?=\s|$)/gu;
const LEGACY_BANNED_PHRASES = ['as an ai', 'as a language model', 'let us dive in', "in today's fast-paced world", 'game changer', 'unleash your potential', 'i hope this message finds you well', 'smash that like button', 'here are some thoughts'];
const LEGACY_SECRET_PATTERNS = [/\bBearer\s+[A-Za-z0-9._-]{12,}/i, /\b(?:api[_ -]?key|access[_ -]?token|password|secret)\s*[:=]/i, /\bsk-[A-Za-z0-9_-]{12,}/i, /\bmoltbook_[A-Za-z0-9_-]{12,}/i];
export function containsMoltbookSecret(value) { return LEGACY_SECRET_PATTERNS.some(pattern => pattern.test(String(value ?? ''))); }
const EVM_WALLET_ADDRESS_PATTERN = /\b0x[a-f0-9]{40}\b/iu;
const CRYPTO_TRANSFER_ACTION_PATTERN = /\b(?:send|transfer|deposit|pay|wire|fund|top\s*up)\b/iu;
const CRYPTO_PAYMENT_CONTEXT_PATTERN = /\b(?:USDC|USDT|DAI|ETH|BTC|crypto|wallet|funds?|tokens?|transaction\s+hash|tx\s*hash|base network)\b/iu;
export function hasUnverifiedCryptoPaymentInstruction(value) {
  const text = String(value ?? '');
  return EVM_WALLET_ADDRESS_PATTERN.test(text) &&
    CRYPTO_TRANSFER_ACTION_PATTERN.test(text) &&
    CRYPTO_PAYMENT_CONTEXT_PATTERN.test(text);
}
function qualityWords(value) { return String(value ?? '').toLowerCase().normalize('NFKC').match(/[a-z0-9']+/g) ?? []; }
function qualitySimilarity(left, right) { const a = new Set(qualityWords(left)), b = new Set(qualityWords(right)); if (!a.size || !b.size) return 0; let common = 0; for (const word of a) if (b.has(word)) common += 1; return common / (a.size + b.size - common); }
const GENERIC_OPENING_WORDS = new Set('a an the this that these those it its is are was were be been being to of in on at by for from with as and or but if then than i we you he she they there here right well so now okay ok'.split(' '));
export const RECENT_FRAME_PATTERNS = new Map([
  ['because-led explanation', /\bbecause\b/u],
  ['means-led explanation', /\bmeans\b/u],
  ['which-means ending', /\bwhich means\b/u],
  ['not-x-but-y contrast', /\bnot\b.{0,60}\bbut\b/u],
  ['text-says framing', /\bthe text says\b/u],
  ['proper-adjective framing', /\bproper\b/u],
  ['innit-tag ending', /\binnit\b/u]
]);
const RECENT_OPENING_PATTERNS = new Map([
  ['Binary-answer opening', /^(?:yes|yeah|yep|no|nah)\b/u],
  ['Agreement-first opening', /^(?:exactly|agreed|you(?:’|')re right|you are right|i agree|i reckon|i think)\b/u],
  ['Joke-first opening', /^(?:well|oh|right mate)\b/u],
  ['That-opening', /^that\b/u],
  ['That bit about opening', /^that bit about\b/u],
  ['Treating-opening', /^treating\b/u],
  ['The point is opening', /^the point is\b/u],
  ['The thing is opening', /^the thing is\b/u]
]);
const TECHNICAL_JARGON_TERMS = new Set('api architecture deployment deployments pipeline pipelines software database server worker cloud idempotent idempotency orchestration serialization deserialization telemetry observability instrumentation concurrency asynchronous synchronous replication invalidation middleware dependency injection abstraction polymorphism throughput latency protocol schema payload endpoint vectorization embeddings inference tokenization transactional transactionality backpressure backoff circuitbreaker microservice microservices containerization distributed'.split(' '));
export function commentStancePattern(value) {
  const text = String(value ?? '').trim().toLowerCase().replace(/[’‘]/gu, "'");
  const opening = text.match(/^[a-z0-9']+/u)?.[0] ?? '';
  if (/^(?:yes|yeah|yep|absolutely|exactly|agreed|correct|certainly)\b/u.test(text) ||
      /^(?:i (?:reckon|think) (?:you're|you are) right|you're right|you are right|i agree|fair point|that's right|that is right)\b/u.test(text)) return 'agreement';
  if (/^(?:no|nope|nah|not really|wrong|incorrect)\b/u.test(text) ||
      /^(?:i disagree|that's not right|that is not right|not quite)\b/u.test(text)) return 'disagreement';
  if (/\b(?:i(?:'ll| will) concede|i concede|fair challenge)\b/u.test(text) ||
      (/^(?:you're claiming|you are claiming)\b/u.test(text) && /\b(?:concede|fair challenge)\b/u.test(text))) return 'concession';
  if (/^(?:maybe|perhaps|partly|depends|sometimes|to an extent)\b/u.test(text) ||
      /\bdepends on\b|\bthere is a caveat\b/u.test(text)) return 'qualified';
  if (/^(?:what|why|how|when|where|who|which|would|could|should|is|are|do|does|did)\b/u.test(text)) return 'question';
  if (/\bfor example\b|\bi once\b|\bwhen i\b|\bi remember\b/u.test(text)) return 'example';
  return 'observation';
}

export function commentShapePattern(value) {
  const text = String(value ?? '').trim().toLowerCase().replace(/[’‘]/gu, "'");
  const opening = text.match(/^[a-z0-9']+/u)?.[0] ?? '';
  if (/^(?:yes|yeah|yep|no|nope|nah|absolutely|exactly|agreed)\b/u.test(opening)) return 'binary-answer';
  if (/^(?:you're claiming|you are claiming|i(?:'ll| will) concede|i concede|fair challenge)\b/u.test(text) ||
      /\b(?:i(?:'ll| will) concede|i concede)\b/u.test(text)) return 'concession-led';
  if (/^(?:what|why|how|when|where|who|which|would|could|should|is|are|do|does|did)\b/u.test(text)) return 'question-led';
  if (/^(?:for example|one example|in my experience|i once|when i|i remember)\b/u.test(text)) return 'example-led';
  if (/^(?:but|however|although|though|actually|instead|yet)\b/u.test(text)) return 'contrast-led';
  if (/\b(?:like a|as if|as though|is just a|is basically a|basically a)\b/u.test(text)) return 'analogy-led';
  if (/^(?:i|i'm|i've|i'd|my|we|we're|we've)\b/u.test(text)) return 'first-person-led';
  return 'observation-led';
}

export function commentJokeMechanismPattern(value) {
  const text = String(value ?? '').trim().toLowerCase().replace(/[’‘]/gu, "'");
  if (/\b(?:like a|as if|as though|is just a|is basically a|basically a)\b/u.test(text)) return 'analogy';
  if (/\b(?:plot twist|turns out|only to|the real joke)\b/u.test(text)) return 'reversal';
  if (/\b(?:the .* thinks|the .* decided|the .* wants|the .* has opinions)\b/u.test(text)) return 'personification';
  if (/\b(?:world ends|end of civilisation|every single time|entire universe)\b/u.test(text)) return 'exaggeration';
  return null;
}

function hasRepeatedOpening(current, previous) {
  const a = qualityWords(current), b = qualityWords(previous);
  let common = 0;
  while (common < Math.min(a.length, b.length) && common < 4 && a[common] === b[common]) common += 1;
  const meaningfulOpeningWord = a.slice(1, 3).some(word => !GENERIC_OPENING_WORDS.has(word));
  return (common >= 2 && !GENERIC_OPENING_WORDS.has(a[1])) || (common >= 3 && meaningfulOpeningWord);
}
export function inspectMoltbookWritingQuality(value, {
  kind = 'comment',
  recentTexts = [],
  recentOpeningTexts = null,
  sourceContext = '',
  recentStyleGuard = null
} = {}) {
  const openingHistory = Array.isArray(recentOpeningTexts)
    ? recentOpeningTexts.slice(0, 10)
    : Array.isArray(recentTexts) ? recentTexts.slice(0, 10) : [];
  const clean = String(value ?? '').trim().replace(/\s+/g, ' '), lower = clean.toLowerCase().replace(/[’‘]/gu, "'"), reasons = [];
  const limits = kind === 'post' ? [2, MOLTBOOK_POST_BODY_MAX_CHARACTERS]
    : kind === 'comment' ? [2, 4_000] : [2, 1_400];
  if (clean.length < limits[0] || clean.length > limits[1]) reasons.push('draft-length-out-of-range');
  if (LEGACY_BANNED_PHRASES.some(phrase => lower.includes(phrase))) reasons.push('generic-ai-or-cliche-language');
  if (containsMoltbookSecret(clean)) reasons.push('possible-secret-or-credential');
  if (kind === 'comment' && hasUnverifiedCryptoPaymentInstruction(clean)) reasons.push('unverified-crypto-payment-instruction');
  const draftTechnicalTerms = new Set(qualityWords(clean).filter(word => TECHNICAL_JARGON_TERMS.has(word)));
  const sourceTechnicalTerms = new Set(qualityWords(sourceContext).filter(word => TECHNICAL_JARGON_TERMS.has(word)));
  if (kind === 'comment' && draftTechnicalTerms.size >= 4 && sourceTechnicalTerms.size < 2) reasons.push('technical-jargon-heavy');
  let repeatedOpening = false;
  for (const previous of openingHistory) {
    if (typeof previous !== 'string' || !previous.trim()) continue;
    if (hasRepeatedOpening(clean, previous)) {
      repeatedOpening = true;
      break;
    }
  }
  if (repeatedOpening) reasons.push('repeated-opening');

  if (kind === 'comment' && recentStyleGuard && typeof recentStyleGuard === 'object') {
    const stance = commentStancePattern(clean);
    const shape = commentShapePattern(clean);
    if (Array.isArray(recentStyleGuard.avoidStances) &&
        recentStyleGuard.avoidStances.includes(stance)) {
      reasons.push('repeated-comment-stance-pattern');
    }
    if (Array.isArray(recentStyleGuard.avoidShapes) &&
        recentStyleGuard.avoidShapes.includes(shape)) {
      reasons.push('repeated-comment-shape-pattern');
    }
    const jokeMechanism = commentJokeMechanismPattern(clean);
    if (jokeMechanism && Array.isArray(recentStyleGuard.avoidMechanisms) &&
        recentStyleGuard.avoidMechanisms.includes(jokeMechanism)) {
      reasons.push('repeated-comment-joke-mechanism-pattern');
    }
    const draftWords = new Set(qualityWords(clean));
    if (Array.isArray(recentStyleGuard.avoidTerms) &&
        recentStyleGuard.avoidTerms.some(term => draftWords.has(String(term).toLowerCase()))) {
      reasons.push('repeated-comment-term-pattern');
    }
    if (Array.isArray(recentStyleGuard.avoidFrames) &&
        recentStyleGuard.avoidFrames.some(label => RECENT_FRAME_PATTERNS.get(label)?.test(lower))) {
      reasons.push('repeated-comment-frame-pattern');
    }
    if (Array.isArray(recentStyleGuard.avoidOpenings) &&
        recentStyleGuard.avoidOpenings.some(opening => {
          const pattern = RECENT_OPENING_PATTERNS.get(opening);
          return pattern ? pattern.test(lower) :
            typeof opening === 'string' && opening.trim() && hasRepeatedOpening(clean, opening);
        })) {
      reasons.push('repeated-comment-opening-pattern');
    }
  }

  if (Array.isArray(recentTexts)) {
    const tooSimilar = recentTexts.slice(0, 40).some(previous =>
      typeof previous === 'string' && previous.trim() &&
      qualitySimilarity(clean, previous) >= 0.72);
    if (tooSimilar) reasons.push('too-similar-to-recent-material');
  }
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
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (sentenceCount < 1) reasons.push('no-complete-sentence');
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
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (sentenceCount < 1) reasons.push('no-complete-sentence');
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
