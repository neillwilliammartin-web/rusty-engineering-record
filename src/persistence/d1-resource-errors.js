const D1_DAILY_ROW_READ_LIMIT = /Your account has exceeded D1['’]s free tier daily row read limit/iu;
const D1_DAILY_ROW_WRITE_LIMIT = /Your account has exceeded D1['’]s free tier daily row write limit/iu;

function errorChainMatches(error, pattern) {
  const seen = new Set();
  let current = error;
  while (current !== null && current !== undefined) {
    if (typeof current !== 'object' && typeof current !== 'function') {
      if (pattern.test(String(current))) return true;
      break;
    }
    if (seen.has(current)) break;
    seen.add(current);
    if (pattern.test(String(current.message ?? ''))) return true;
    current = current.cause;
  }
  return pattern.test(String(error ?? ''));
}

export function isD1DailyRowReadLimitError(error) {
  return errorChainMatches(error, D1_DAILY_ROW_READ_LIMIT);
}

export function isD1DailyRowWriteLimitError(error) {
  return errorChainMatches(error, D1_DAILY_ROW_WRITE_LIMIT);
}

export function getD1DailyResource(error) {
  if (isD1DailyRowReadLimitError(error)) return 'read';
  if (isD1DailyRowWriteLimitError(error)) return 'write';
  return null;
}

export function isD1DailyResourceLimitError(error) {
  return getD1DailyResource(error) !== null;
}
