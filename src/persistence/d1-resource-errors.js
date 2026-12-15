const D1_DAILY_ROW_READ_LIMIT = /exceeded D1['’]s free tier daily row read limit/iu;

export function isD1DailyRowReadLimitError(error) {
  const seen = new Set();
  let current = error;
  while (current && (typeof current === 'object' || typeof current === 'function') && !seen.has(current)) {
    seen.add(current);
    if (Number(current.code) === 7500 || D1_DAILY_ROW_READ_LIMIT.test(String(current.message ?? ''))) {
      return true;
    }
    current = current.cause;
  }
  return D1_DAILY_ROW_READ_LIMIT.test(String(error ?? ''));
}
