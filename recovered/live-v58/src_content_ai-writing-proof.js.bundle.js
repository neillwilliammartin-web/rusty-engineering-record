var AI_WRITER_PROVIDER = "cloudflare-workers-ai";
function createAiWritingProof({ model, neurons, reservationId, usageVerified, purpose }) {
  if (typeof model !== "string" || !model.trim()) throw new TypeError("AI writer model is required");
  if (!Number.isFinite(neurons) || neurons < 0) throw new TypeError("AI writer Neuron charge is required");
  if (typeof reservationId !== "string" || !reservationId.trim()) throw new TypeError("AI writer reservation ID is required");
  if (typeof usageVerified !== "boolean") throw new TypeError("AI usage verification status is required");
  return Object.freeze({
    provider: AI_WRITER_PROVIDER,
    model: model.trim(),
    neurons,
    reservationId: reservationId.trim(),
    usageVerified,
    ...typeof purpose === "string" && purpose.trim() ? { purpose: purpose.trim() } : {}
  });
}
__name(createAiWritingProof, "createAiWritingProof");
function isAiWritingProof(value) {
  return Boolean(value && typeof value === "object" && value.provider === AI_WRITER_PROVIDER && typeof value.model === "string" && value.model.trim() && Number.isFinite(value.neurons) && value.neurons >= 0 && typeof value.reservationId === "string" && value.reservationId.trim() && typeof value.usageVerified === "boolean");
}
__name(isAiWritingProof, "isAiWritingProof");