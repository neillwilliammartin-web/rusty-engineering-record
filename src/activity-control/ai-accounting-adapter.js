const RPC_METHODS = Object.freeze([
  'seedAiAllowance',
  'reserveUsage',
  'settleUsage',
  'getAiQuotaLock',
  'saveAiQuotaLock',
  'listAiReservations',
  'listRecentPublicComments'
]);

/**
 * Adapt only the isolated Durable Object RPC stub to the AI writer repository
 * contract. This adapter deliberately accepts no D1 repository and has no
 * fallback path: a missing or malformed RPC fails before inference.
 */
export function createActivityControlAiRepository(stub) {
  if (!stub || typeof stub !== 'object') {
    throw new TypeError('activity-control Durable Object stub is required');
  }
  for (const method of RPC_METHODS) {
    if (typeof stub[method] !== 'function') {
      throw new TypeError('activity-control AI RPC method is missing: ' + method);
    }
  }

  return Object.freeze({
    async seedAiAllowance(input) {
      const result = await stub.seedAiAllowance(input);
      if (!result || !['seeded', 'already-seeded'].includes(result.status) ||
          result.dayUtc !== input?.dayUtc) {
        throw new Error('activity-control AI allowance seed was not confirmed');
      }
      return result;
    },

    async reserveUsage(bucket, estimatedNeurons, reservationId, at, attribution = {}) {
      if (!attribution || attribution.provider !== 'cloudflare-workers-ai' ||
          typeof attribution.providerModel !== 'string' ||
          !/^@[a-z0-9][a-z0-9/_-]{2,119}$/iu.test(attribution.providerModel)) {
        throw new Error('activity-control AI provider attribution is required');
      }
      const result = await stub.reserveUsage(bucket, estimatedNeurons, reservationId, at, attribution);
      if (!result || typeof result !== 'object' || typeof result.ok !== 'boolean') {
        throw new Error('activity-control AI reservation response is invalid');
      }
      if (result.ok === true) {
        const savedProviderModel = result.reservation?.providerModel ?? result.reservation?.provider_model;
        if (result.reservation?.id !== reservationId ||
            result.reservation?.status !== 'pending' ||
            result.reservation?.provider !== attribution.provider ||
            savedProviderModel !== attribution.providerModel) {
          throw new Error('activity-control AI reservation was not durably confirmed');
        }
        return { ...result, reservation: {
          ...result.reservation, providerModel: savedProviderModel
        } };
      }
      if (result.ok === false && (typeof result.reason !== 'string' || !result.reason)) {
        throw new Error('activity-control AI reservation denial is unclassified');
      }
      return result;
    },

    async settleUsage(reservationId, actualNeurons, options) {
      const result = await stub.settleUsage(reservationId, actualNeurons, options);
      if (result !== true) throw new Error('activity-control AI settlement was not confirmed');
      return true;
    },

    async getAiQuotaLock(dayUtc) {
      const result = await stub.getAiQuotaLock(dayUtc);
      if (result !== null && (!result || typeof result !== 'object' || result.dayUtc !== dayUtc)) {
        throw new Error('activity-control AI quota-lock response is invalid');
      }
      return result;
    },

    async saveAiQuotaLock(lock) {
      const result = await stub.saveAiQuotaLock(lock);
      if (result?.saved !== true) throw new Error('activity-control AI quota lock was not confirmed');
      return result;
    },

    async listAiReservations(dayUtc) {
      if (typeof dayUtc !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(dayUtc)) {
        throw new TypeError('AI reservation ledger day is invalid');
      }
      const result = await stub.listAiReservations(dayUtc);
      if (!Array.isArray(result) || result.length > 189 || result.some(record =>
        !record || typeof record !== 'object' ||
        typeof record.reservationId !== 'string' || !record.reservationId ||
        record.dayUtc !== dayUtc || typeof record.bucket !== 'string' || !record.bucket ||
        !Number.isSafeInteger(record.reservedNeurons) || record.reservedNeurons < 1 ||
        !(record.actualNeurons === null || (Number.isSafeInteger(record.actualNeurons) && record.actualNeurons >= 0)) ||
        typeof record.purpose !== 'string' || !record.purpose ||
        typeof record.reservedAt !== 'string' ||
        !(record.settledAt === null || typeof record.settledAt === 'string') ||
        !(record.usageSource === null || ['estimated', 'measured'].includes(record.usageSource)) ||
        !['pending', 'settled'].includes(record.status) ||
        !((record.provider === null && record.providerModel === null) ||
          (record.provider === 'cloudflare-workers-ai' &&
            typeof record.providerModel === 'string' &&
            /^@[a-z0-9][a-z0-9/_-]{2,119}$/iu.test(record.providerModel))))) {
        throw new Error('activity-control AI reservation ledger response is invalid');
      }
      return result;
    },

    async listRecentPublicComments(limit = 10) {
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 10) {
        throw new TypeError('public comment history limit must be between 1 and 10');
      }
      const result = await stub.listRecentPublicComments(limit);
      if (!Array.isArray(result) || result.length > limit || result.some(record =>
        !record || typeof record !== 'object' || typeof record.publicText !== 'string' ||
        record.publicReadback?.visible !== true)) {
        throw new Error('activity-control verified public comment history is invalid');
      }
      return result;
    }
  });
}

export { RPC_METHODS as ACTIVITY_CONTROL_AI_RPC_METHODS };
