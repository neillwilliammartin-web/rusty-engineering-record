const D1_DAILY_ROW_READ_LIMIT = /Your account has exceeded D1['’]s free tier daily row read limit/iu;
const D1_DAILY_ROW_WRITE_LIMIT = /Your account has exceeded D1['’]s free tier daily row write limit/iu;
// Cloudflare D1 Free also caps each Worker invocation at 50 D1 queries.
// This is a distinct provider error from the daily row-read/write allowances.
const D1_INVOCATION_QUERY_LIMIT = /Too many API requests by single Worker invocation/iu;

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

export function isD1InvocationQueryLimitError(error) {
  return errorChainMatches(error, D1_INVOCATION_QUERY_LIMIT);
}

export function getD1DailyResource(error) {
  if (isD1DailyRowReadLimitError(error)) return 'read';
  if (isD1DailyRowWriteLimitError(error)) return 'write';
  return null;
}

export function getD1Resource(error) {
  return getD1DailyResource(error) ?? (isD1InvocationQueryLimitError(error) ? 'query' : null);
}

export function isD1ResourceLimitError(error) {
  return getD1Resource(error) !== null;
}

// Kept as the compatibility predicate used by existing fail-closed paths.
// It now includes the per-invocation query ceiling as well as daily row limits.
export function isD1DailyResourceLimitError(error) {
  return isD1ResourceLimitError(error);
}
