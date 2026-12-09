const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu;
const SENTENCE_END_PATTERN = /[.!?]["'’”)]?(?=\s|$)/gu;

export function countMoltbookCommentWords(value) {
  return (String(value ?? '').match(WORD_PATTERN) ?? []).length;
}

export function isCompleteMoltbookCommentDraft(value) {
  const text = String(value ?? '').trim();
  const words = countMoltbookCommentWords(text);
  if (words < 4 || words > 70 || /[\r\n]/u.test(text)) return false;
  if (!/[.!?]["'’”)]?$/u.test(text)) return false;
  if (/(?:\.{2,}|…)["'’”)]?$/u.test(text)) return false;
  if (/[,:;—–-]["'’”)]?$/u.test(text)) return false;

  const sentenceCount = [...text.matchAll(SENTENCE_END_PATTERN)].length;
  if (words <= 25 && sentenceCount !== 1) return false;
  if (words > 25 && (sentenceCount < 2 || sentenceCount > 4)) return false;

  const finalClause = text.replace(/[.!?]["'’”)]?$/u, '').trim();
  const finalWord = finalClause.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?$/u)?.[0]?.toLowerCase();
  return !finalWord || !/^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord);
}

export function isCompleteMoltbookNotificationReplyDraft(value) {
  const text = String(value ?? '').trim();
  const words = countMoltbookCommentWords(text);
  if (words < 4 || words > 25 || /[\r\n]/u.test(text)) return false;
  if (!/[.!?]["'’”)]?$/u.test(text)) return false;
  if (/(?:\.{2,}|…)["'’”)]?$/u.test(text)) return false;
  if (/[,:;—–-]["'’”)]?$/u.test(text)) return false;
  if ([...text.matchAll(SENTENCE_END_PATTERN)].length !== 1) return false;
  const finalClause = text.replace(/[.!?]["'’”)]?$/u, '').trim();
  const finalWord = finalClause.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?$/u)?.[0]?.toLowerCase();
  return !finalWord || !/^(?:and|but|or|because|with|to|for|the|a|an|is|are|was|were|of|in|on|at|if|when|then|that|which|already|just|before|after)$/u.test(finalWord);
}
