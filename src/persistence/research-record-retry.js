import { isD1DailyRowReadLimitError } from './d1-resource-errors.js';

function isTransientResearchSaveError(error) {
  const message = String(error?.message ?? error ?? '');
  const status = Number(error?.status);
  const code = String(error?.code ?? '');
  if (/quota|daily.{0,24}limit|limit.{0,24}daily|rate.?limit|too many requests/iu.test(message) ||
      code === '7500' || status === 429) return false;
  return [408, 425, 500, 502, 503, 504].includes(status) ||
    ['AbortError', 'TimeoutError'].includes(String(error?.name ?? '')) ||
    /timed? ?out|temporary|temporarily unavailable|network|socket|connection reset|fetch failed|database is locked|\bbusy\b/iu.test(message) ||
    ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(code);
}

/**
 * Save one durable learning/example record, retrying only a clearly transient
 * failure once. The caller must pass the same stable record ID on both tries.
 * D1 daily quota exhaustion propagates immediately and is never retried.
 */
export async function saveResearchRecordWithTransientRetry(repository, record) {
  if (typeof repository?.saveResearchRecord !== 'function') return false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await repository.saveResearchRecord(record);
      return true;
    } catch (error) {
      if (isD1DailyRowReadLimitError(error)) throw error;
      if (attempt === 0 && isTransientResearchSaveError(error)) continue;
      return false;
    }
  }
  return false;
}
