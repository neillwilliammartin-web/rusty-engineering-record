export const PUBLIC_ACTION_MIN_GAP_MS = 21_000;

const transports = new Set(['accepted', 'rejected', 'timeout', 'unknown-before-recovery', 'not-sent', 'disabled']);
const readbacks = new Set(['visible', 'visible-unverified', 'not-visible', 'unavailable']);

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
  const workProfile = input.workProfile ?? null;
  if (workProfile !== null && !['a', 'b'].includes(workProfile)) throw new TypeError('workProfile must be a or b');
  return Object.freeze({
    id: required(input.id, 'id'),
    idempotencyKey: required(input.idempotencyKey, 'idempotencyKey'),
    kind: required(input.kind, 'kind'),
    sourceId: required(input.sourceId, 'sourceId'),
    ...(workProfile ? { workProfile } : {}),
    payload: freezeDeep(structuredClone(input.payload)),
    createdAt: new Date(createdAtMs).toISOString(),
    state: 'intent-saved'
  });
}

export function resolvePublicAction(intent, transportOutcome, publicReadback) {
  if (!intent || intent.state !== 'intent-saved') throw new TypeError('saved intent required');
  if (!transports.has(transportOutcome)) throw new TypeError('unknown transport outcome');
  if (!readbacks.has(publicReadback)) throw new TypeError('unknown public readback');

  if (publicReadback === 'visible-unverified') {
    // Public posts stay in readback-only recovery until their challenge is
    // confirmed. An independently visible comment is complete for the owner,
    // but remains ineligible for positive-example capture until verification.
    if (intent.kind === 'post') {
      return {
        state: 'uncertain',
        retryable: false,
        reason: 'post-visible-verification-pending'
      };
    }
    if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(intent.kind)) {
      return {
        state: 'uncertain',
        retryable: false,
        reason: 'comment-visible-verification-pending'
      };
    }
    return {
      state: 'uncertain',
      retryable: false,
      reason: 'public-action-visible-verification-pending'
    };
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
