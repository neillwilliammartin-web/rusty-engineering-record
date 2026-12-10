const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
const SENTENCE_END_PATTERN = /[.!?]["'’”)]?(?=\s|$)/gu;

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
  if (wordCount > 70) reasons.push('too-many-words');
  if (hasLineBreak) reasons.push('line-break');
  if (!hasTerminalPunctuation) reasons.push('missing-terminal-punctuation');
  if (endsWithEllipsis) reasons.push('trailing-ellipsis');
  if (endsWithDanglingPunctuation) reasons.push('dangling-punctuation');
  if (wordCount <= 25 && sentenceCount !== 1) reasons.push('not-one-sentence');
  if (wordCount > 25 && (sentenceCount < 2 || sentenceCount > 4)) reasons.push('sentence-count-out-of-range');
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
