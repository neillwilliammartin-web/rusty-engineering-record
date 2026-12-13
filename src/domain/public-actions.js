const transports = new Set(['accepted', 'rejected', 'timeout', 'unknown-before-recovery', 'not-sent', 'disabled']);
const readbacks = new Set(['visible', 'visible-unverified', 'visible-parent-mismatch', 'not-visible', 'unavailable']);

function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${name} must be non-empty`);
  return value.trim();
}

function freezeDeep(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeDeep);
    Object.freeze(value);
  }
  return value;
}

export function createPublicActionIntent(input) {
  if (!input || typeof input !== 'object') throw new TypeError('intent must be an object');
  const createdAtMs = Date.parse(input.createdAt);
  if (!Number.isFinite(createdAtMs)) throw new TypeError('createdAt must be a valid date');
  if (!input.payload || typeof input.payload !== 'object' || Array.isArray(input.payload)) {
    throw new TypeError('payload must be an object');
  }
  return Object.freeze({
    id: required(input.id, 'id'),
    idempotencyKey: required(input.idempotencyKey, 'idempotencyKey'),
    kind: required(input.kind, 'kind'),
    sourceId: required(input.sourceId, 'sourceId'),
    payload: freezeDeep(structuredClone(input.payload)),
    createdAt: new Date(createdAtMs).toISOString(),
    state: 'intent-saved'
  });
}

export function resolvePublicAction(intent, transportOutcome, publicReadback) {
  if (!intent || intent.state !== 'intent-saved') throw new TypeError('saved intent required');
  if (!transports.has(transportOutcome)) throw new TypeError('unknown transport outcome');
  if (!readbacks.has(publicReadback)) throw new TypeError('unknown public readback');

  if (publicReadback === 'visible-parent-mismatch') {
    // The exact comment is publicly listed, but it is attached to the wrong
    // parent. Never resubmit it: report visibility, retain uncertainty and
    // keep the original reservation protected.
    return { state: 'uncertain', retryable: false, reason: 'public-comment-visible-but-parent-mismatch' };
  }
  if (publicReadback === 'visible-unverified') {
    // Owner-visible public content is complete for the user-facing objective.
    // Keep platform challenge verification as separate evidence; it must not
    // block unrelated work or cause a visible item to be submitted again.
    return { state: 'visible', retryable: false, reason: 'public-readback-confirmed-verification-pending' };
  }
  if (publicReadback === 'visible') {
    return { state: 'visible', retryable: false, reason: 'public-readback-confirmed' };
  }
  if (transportOutcome === 'disabled') {
    return { state: 'not-visible', retryable: false, reason: 'public-actions-disabled' };
  }
  if (transportOutcome === 'not-sent') {
    return { state: 'not-visible', retryable: true, reason: 'submission-not-sent' };
  }
  if (transportOutcome === 'rejected') {
    return { state: 'not-visible', retryable: false, reason: 'platform-rejected' };
  }
  return {
    state: 'uncertain',
    retryable: false,
    reason: publicReadback === 'unavailable'
      ? 'public-readback-unavailable'
      : 'public-readback-not-confirmed'
  };
}
