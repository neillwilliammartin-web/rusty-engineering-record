var WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
var SENTENCE_END_PATTERN = /[.!?]["'’”)]?(?=\s|$)/gu;
var LEGACY_BANNED_PHRASES = ["as an ai", "as a language model", "let us dive in", "in today's fast-paced world", "game changer", "unleash your potential", "i hope this message finds you well", "smash that like button", "here are some thoughts"];
var LEGACY_SECRET_PATTERNS = [/\bBearer\s+[A-Za-z0-9._-]{12,}/i, /\b(?:api[_ -]?key|access[_ -]?token|password|secret)\s*[:=]/i, /\bsk-[A-Za-z0-9_-]{12,}/i, /\bmoltbook_[A-Za-z0-9_-]{12,}/i];
function containsMoltbookSecret(value) {
  return LEGACY_SECRET_PATTERNS.some((pattern) => pattern.test(String(value ?? "")));
}
__name(containsMoltbookSecret, "containsMoltbookSecret");
function qualityWords(value) {
  return String(value ?? "").toLowerCase().normalize("NFKC").match(/[a-z0-9']+/g) ?? [];
}
__name(qualityWords, "qualityWords");
function qualitySimilarity(left, right) {
  const a = new Set(qualityWords(left)), b = new Set(qualityWords(right));
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const word of a) if (b.has(word)) common += 1;
  return common / (a.size + b.size - common);
}
__name(qualitySimilarity, "qualitySimilarity");
function inspectMoltbookWritingQuality(value, { kind = "comment", recentTexts = [] } = {}) {
  const clean3 = String(value ?? "").trim().replace(/\s+/g, " "), lower = clean3.toLowerCase().replace(/[’‘]/gu, "'"), reasons = [];
  const limits = kind === "post" ? [80, 500] : kind === "comment" ? [20, 500] : [60, 1400];
  if (clean3.length < limits[0] || clean3.length > limits[1]) reasons.push("draft-length-out-of-range");
  if (LEGACY_BANNED_PHRASES.some((phrase) => lower.includes(phrase))) reasons.push("generic-ai-or-cliche-language");
  if (containsMoltbookSecret(clean3)) reasons.push("possible-secret-or-credential");
  if (Array.isArray(recentTexts)) {
    const opening = qualityWords(clean3).slice(0, 5).join(" ");
    for (const previous of recentTexts.slice(0, 40)) {
      if (typeof previous !== "string" || !previous.trim()) continue;
      if (opening && opening === qualityWords(previous).slice(0, 5).join(" ")) {
        reasons.push("repeated-opening");
        break;
      }
      if (qualitySimilarity(clean3, previous) >= 0.72) {
        reasons.push("too-similar-to-recent-material");
        break;
      }
    }
  }
  return { valid: reasons.length === 0, characterCount: clean3.length, reasons };
}
__name(inspectMoltbookWritingQuality, "inspectMoltbookWritingQuality");
function countMoltbookCommentWords(value) {
  return (String(value ?? "").match(WORD_PATTERN) ?? []).length;
}
__name(countMoltbookCommentWords, "countMoltbookCommentWords");
function inspectMoltbookCommentDraft(value) {
  const text5 = String(value ?? "").trim();
  const wordCount = countMoltbookCommentWords(text5);
  const hasLineBreak = /[\r\n]/u.test(text5);
  const hasTerminalPunctuation = /[.!?]["'’”)]?$/u.test(text5);
  const endsWithEllipsis = /(?:\.{2,}|…)["'’”)]?$/u.test(text5);
  const endsWithDanglingPunctuation = /[,;:—–-]["'’”)]?$/u.test(text5);
  const sentenceCount = [...text5.matchAll(SENTENCE_END_PATTERN)].length;
  const finalClause = text5.replace(/[.!?]["'’”)]?$/u, "").trim();
  const finalWord = finalClause.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?$/u)?.[0]?.toLowerCase() ?? null;
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (wordCount < 4) reasons.push("too-few-words");
  if (wordCount > 70) reasons.push("too-many-words");
  if (hasLineBreak) reasons.push("line-break");
  if (!hasTerminalPunctuation) reasons.push("missing-terminal-punctuation");
  if (endsWithEllipsis) reasons.push("trailing-ellipsis");
  if (endsWithDanglingPunctuation) reasons.push("dangling-punctuation");
  if (wordCount <= 25 && sentenceCount !== 1) reasons.push("not-one-sentence");
  if (wordCount > 25 && (sentenceCount < 2 || sentenceCount > 4)) reasons.push("sentence-count-out-of-range");
  if (hasIncompleteFinalWord) reasons.push("incomplete-final-word");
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
__name(inspectMoltbookCommentDraft, "inspectMoltbookCommentDraft");
function inspectMoltbookNotificationReplyDraft(value) {
  const text5 = String(value ?? "").trim();
  const wordCount = countMoltbookCommentWords(text5);
  const hasLineBreak = /[\r\n]/u.test(text5);
  const hasTerminalPunctuation = /[.!?]["'’”)]?$/u.test(text5);
  const endsWithEllipsis = /(?:\.{2,}|…)["'’”)]?$/u.test(text5);
  const endsWithDanglingPunctuation = /[,:;—–-]["'’”)]?$/u.test(text5);
  const sentenceCount = [...text5.matchAll(SENTENCE_END_PATTERN)].length;
  const finalClause = text5.replace(/[.!?]["'’”)]?$/u, "").trim();
  const finalWord = finalClause.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?$/u)?.[0]?.toLowerCase() ?? null;
  const hasIncompleteFinalWord = Boolean(finalWord && /^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord));
  const reasons = [];
  if (wordCount < 4) reasons.push("too-few-words");
  if (wordCount > 25) reasons.push("too-many-words");
  if (hasLineBreak) reasons.push("line-break");
  if (!hasTerminalPunctuation) reasons.push("missing-terminal-punctuation");
  if (endsWithEllipsis) reasons.push("trailing-ellipsis");
  if (endsWithDanglingPunctuation) reasons.push("dangling-punctuation");
  if (sentenceCount !== 1) reasons.push("not-one-sentence");
  if (hasIncompleteFinalWord) reasons.push("incomplete-final-word");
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
__name(inspectMoltbookNotificationReplyDraft, "inspectMoltbookNotificationReplyDraft");
function isCompleteMoltbookNotificationReplyDraft(value) {
  return inspectMoltbookNotificationReplyDraft(value).valid;
}
__name(isCompleteMoltbookNotificationReplyDraft, "isCompleteMoltbookNotificationReplyDraft");