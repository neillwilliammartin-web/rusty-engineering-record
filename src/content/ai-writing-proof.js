import { isKnownRustySkillId } from '../agent/rusty-skills.js';

export const AI_WRITER_PROVIDER = 'cloudflare-workers-ai';

export function createAiWritingProof({ model, neurons, reservationId, usageVerified, purpose, skillIds }) {
  if (typeof model !== 'string' || !model.trim()) throw new TypeError('AI writer model is required');
  if (!Number.isFinite(neurons) || neurons < 0) throw new TypeError('AI writer Neuron charge is required');
  if (typeof reservationId !== 'string' || !reservationId.trim()) throw new TypeError('AI writer reservation ID is required');
  if (typeof usageVerified !== 'boolean') throw new TypeError('AI usage verification status is required');
  if (skillIds !== undefined && (!Array.isArray(skillIds) || skillIds.some(id => !isKnownRustySkillId(id)))) {
    throw new TypeError('AI writer skill IDs are invalid');
  }
  const normalizedSkillIds = skillIds === undefined ? undefined : [...new Set(skillIds)];
  return Object.freeze({
    provider: AI_WRITER_PROVIDER,
    model: model.trim(),
    neurons,
    reservationId: reservationId.trim(),
    usageVerified,
    ...(typeof purpose === 'string' && purpose.trim() ? { purpose: purpose.trim() } : {}),
    ...(normalizedSkillIds ? { skillIds: Object.freeze(normalizedSkillIds) } : {})
  });
}

export function isAiWritingProof(value) {
  return Boolean(value && typeof value === 'object' &&
    value.provider === AI_WRITER_PROVIDER &&
    typeof value.model === 'string' && value.model.trim() &&
    Number.isFinite(value.neurons) && value.neurons >= 0 &&
    typeof value.reservationId === 'string' && value.reservationId.trim() &&
    typeof value.usageVerified === 'boolean' &&
    (!Object.hasOwn(value, 'skillIds') || (Array.isArray(value.skillIds) && value.skillIds.every(isKnownRustySkillId))));
}
