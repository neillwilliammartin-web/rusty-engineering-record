const STORAGE_PREFIX = 'rusty:submission:v1:';
const TERMINAL_STATES = new Set(['published']);
const TRANSPORTS = new Set(['not-sent', 'rejected', 'accepted', 'timeout', 'unknown']);

function required(value, name, max = 256) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max || value.trim() !== value) {
    throw new Error('invalid-' + name);
  }
  return value;
}

function validIdentity(identity) {
  if (!identity || typeof identity !== 'object' || Array.isArray(identity)) throw new Error('invalid-owner-identity');
  const dayUtc = required(identity.dayUtc, 'day-utc', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(dayUtc) ||
      new Date(dayUtc + 'T00:00:00.000Z').toISOString().slice(0, 10) !== dayUtc) {
    throw new Error('invalid-day-utc');
  }
  const profile = required(identity.profile, 'profile', 1);
  if (!['a', 'b'].includes(profile)) throw new Error('invalid-profile');
  const kind = required(identity.kind, 'kind', 16);
  if (!['comment', 'reply', 'thread', 'post'].includes(kind) || (kind === 'post' && profile !== 'a')) {
    throw new Error('invalid-action-kind-or-profile');
  }
  const contentHash = required(identity.contentHash, 'content-hash', 64);
  if (!/^[a-f0-9]{64}$/u.test(contentHash)) throw new Error('invalid-content-hash');
  return Object.freeze({
    dayUtc,
    profile,
    actionId: required(identity.actionId, 'action-id', 128),
    jobId: required(identity.jobId, 'job-id', 128),
    idempotencyKey: required(identity.idempotencyKey, 'idempotency-key', 256),
    kind,
    targetId: identity.targetId == null ? null : required(identity.targetId, 'target-id', 256),
    contentHash,
    reservationId: required(identity.reservationId, 'reservation-id', 256)
  });
}

function clone(value) {
  return value == null ? value : structuredClone(value);
}

function append(state, event) {
  return {
    ...state,
    revision: state.revision + 1,
    events: [...state.events, Object.freeze({ ...event, revision: state.revision + 1 })]
  };
}

function sameIdentity(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function validateReceipt(receipt) {
  if (receipt == null) return null;
  if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) throw new Error('invalid-transport-receipt');
  const allowed = new Set(['statusCode', 'remoteId', 'requestId']);
  if (Object.keys(receipt).some(key => !allowed.has(key))) throw new Error('invalid-transport-receipt');
  const statusCode = receipt.statusCode;
  if (!Number.isInteger(statusCode) || statusCode < 100 || statusCode > 599) throw new Error('invalid-receipt-status-code');
  const remoteId = receipt.remoteId == null ? null : required(receipt.remoteId, 'receipt-remote-id', 256);
  const requestId = receipt.requestId == null ? null : required(receipt.requestId, 'receipt-request-id', 128);
  return { statusCode, remoteId, requestId };
}

function validateReadback(identity, proof, recordedAt) {
  if (!proof || typeof proof !== 'object' || Array.isArray(proof)) throw new Error('invalid-readback-proof');
  if (proof.source !== 'authoritative-rendered-get' || proof.readbackStatusCode !== 200 || proof.profile !== identity.profile ||
      proof.kind !== identity.kind || (proof.targetId ?? null) !== identity.targetId ||
      proof.contentHash !== identity.contentHash ||
      typeof proof.readbackAt !== 'string' || !Number.isFinite(Date.parse(proof.readbackAt)) ||
      Date.parse(proof.readbackAt) > Date.parse(recordedAt)) {
    throw new Error('readback-identity-or-time-mismatch');
  }
  if (proof.visible === true && (typeof proof.remoteId !== 'string' || !proof.remoteId ||
      proof.outcomeRef == null || typeof proof.outcomeRef !== 'string' || !proof.outcomeRef)) {
    throw new Error('visible-readback-identity-incomplete');
  }
  if (proof.visible !== true && proof.visible !== false) throw new Error('readback-visibility-unknown');
  return {
    source: proof.source,
    visible: proof.visible,
    readbackAt: proof.readbackAt,
    readbackStatusCode: 200,
    remoteId: proof.visible ? required(proof.remoteId, 'readback-remote-id', 256) : null,
    outcomeRef: proof.visible ? required(proof.outcomeRef, 'outcome-ref', 256) : null,
    verifiedBadge: proof.visible && proof.verifiedBadge === true
  };
}

/**
 * Pure, append-only submission protocol. It never performs network I/O.
 * A durable 'started' transition is the one-way POST authorisation boundary.
 */
export function transitionSubmission(current, command) {
  if (!current || current.schemaVersion !== 1 || !Array.isArray(current.events)) {
    throw new Error('invalid-submission-state');
  }
  if (!command || typeof command !== 'object' || Array.isArray(command)) throw new Error('invalid-submission-command');
  const commandId = required(command.commandId, 'command-id', 128);
  if (current.events.some(event => event.commandId === commandId)) {
    const prior = current.events.find(event => event.commandId === commandId);
    if (prior.type !== command.type) throw new Error('command-id-conflict');
    return { state: clone(current), result: { status: current.status, idempotent: true, postAllowed: false } };
  }
  const at = required(command.at, 'transition-time', 40);
  if (!Number.isFinite(Date.parse(at)) || new Date(Date.parse(at)).toISOString() !== at) throw new Error('invalid-transition-time');
  const base = { commandId, at, type: command.type };
  if (TERMINAL_STATES.has(current.status)) {
    if (command.type === 'settle') {
      return { state: clone(current), result: { status: current.status, idempotent: true, postAllowed: false, slotReleased: current.slotReleased } };
    }
    throw new Error('submission-already-terminal');
  }
  let next;
  let result;

  switch (command.type) {
    case 'claim-send': {
      if (current.status !== 'prepared') throw new Error('send-already-claimed-or-action-not-prepared');
      const permit = required(command.sendPermit, 'send-permit', 128);
      next = append({ ...current, status: 'started', sendPermit: permit, startedAt: at }, base);
      result = { status: 'started', postAllowed: true, sendPermit: permit };
      break;
    }
    case 'record-transport': {
      if (current.status !== 'started') throw new Error('transport-receipt-requires-started');
      const transport = required(command.transportOutcome, 'transport-outcome', 40);
      if (!TRANSPORTS.has(transport)) throw new Error('invalid-transport-outcome');
      const receipt = validateReceipt(command.receipt);
      if (transport === 'accepted' && !receipt) throw new Error('accepted-transport-requires-receipt');
      next = append({ ...current, status: 'receipt-saved', transportOutcome: transport, receipt, receiptAt: at }, { ...base, transportOutcome: transport, receipt });
      result = { status: 'receipt-saved', postAllowed: false };
      break;
    }
    case 'record-readback': {
      if (!['started', 'receipt-saved', 'quarantined'].includes(current.status)) throw new Error('readback-requires-started-or-receipt');
      const proof = validateReadback(current.identity, command.proof, at);
      if (Date.parse(proof.readbackAt) < Date.parse(current.startedAt)) throw new Error('readback-before-send-claim');
      const transportOutcome = current.transportOutcome ?? 'unknown';
      next = append({ ...current, status: 'readback-saved', transportOutcome, readback: proof, readbackAt: at }, { ...base, transportOutcome, readback: proof });
      result = { status: 'readback-saved', postAllowed: false };
      break;
    }
    case 'settle': {
      if (current.status !== 'readback-saved') throw new Error('settlement-requires-readback');
      const visible = current.readback?.visible === true;
      const releasable = !visible && ['not-sent', 'rejected'].includes(current.transportOutcome);
      if (!visible && !releasable) {
        next = append({ ...current, status: 'quarantined', slotReleased: false, publication: 'uncertain' }, { ...base, publication: 'uncertain', slotReleased: false });
        result = { status: 'quarantined', slotReleased: false, publication: 'uncertain', postAllowed: false };
      } else if (visible) {
        next = append({
          ...current, status: 'published', slotReleased: false, publication: 'pass',
          challengeVerified: current.readback.verifiedBadge,
          remoteId: current.readback.remoteId, outcomeRef: current.readback.outcomeRef
        }, { ...base, publication: 'pass', challengeVerified: current.readback.verifiedBadge, remoteId: current.readback.remoteId, outcomeRef: current.readback.outcomeRef });
        result = {
          status: 'published', slotReleased: false, publication: 'pass',
          challengeVerified: current.readback.verifiedBadge, postAllowed: false
        };
      } else {
        next = append({ ...current, status: 'quarantined', slotReleased: true, publication: 'not-visible' }, { ...base, publication: 'not-visible', slotReleased: true });
        result = { status: 'quarantined', slotReleased: true, publication: 'not-visible', postAllowed: false };
      }
      break;
    }
    default:
      throw new Error('unknown-submission-transition');
  }

  return { state: next, result };
}

export function createPreparedSubmission(identity, { commandId, at } = {}) {
  const owner = validIdentity(identity);
  const id = required(commandId, 'command-id', 128);
  if (!Number.isFinite(Date.parse(at)) || new Date(Date.parse(at)).toISOString() !== at) throw new Error('invalid-prepared-time');
  return {
    schemaVersion: 1,
    identity: owner,
    status: 'prepared',
    revision: 0,
    createdAt: at,
    sendPermit: null,
    startedAt: null,
    transportOutcome: null,
    receipt: null,
    receiptAt: null,
    readback: null,
    readbackAt: null,
    slotReleased: false,
    events: [{ commandId: id, at, type: 'prepare', revision: 0 }]
  };
}

export function createSubmissionProtocolStore(storage) {
  if (!storage || typeof storage.transactionSync !== 'function') {
    throw new TypeError('transactional-key-value-storage-required');
  }
  return Object.freeze({
    prepare(identity, options) {
      const state = createPreparedSubmission(identity, options);
      const key = STORAGE_PREFIX + state.identity.actionId;
      return storage.transactionSync(tx => {
        const existing = tx.get(key);
        if (existing) {
          if (!sameIdentity(existing.identity, state.identity)) throw new Error('conflicting-submission-owner');
          return {
            status: existing.status === 'prepared' ? 'already-prepared' : 'already-exists',
            state: clone(existing)
          };
        }
        tx.put(key, state);
        return { status: 'prepared', state: clone(state) };
      });
    },
    get(actionId) {
      const key = STORAGE_PREFIX + required(actionId, 'action-id', 128);
      return storage.transactionSync(tx => clone(tx.get(key) ?? null));
    },
    apply(actionId, command) {
      const key = STORAGE_PREFIX + required(actionId, 'action-id', 128);
      return storage.transactionSync(tx => {
        const current = tx.get(key);
        if (!current) throw new Error('submission-not-found');
        const transitioned = transitionSubmission(current, command);
        if (transitioned.state !== current) tx.put(key, transitioned.state);
        return { ...transitioned.result, state: clone(transitioned.state) };
      });
    }
  });
}

export function getSubmissionRecoveryMode(record) {
  if (!record) return 'prepare';
  if (record.status === 'prepared') return 'claim-then-post';
  if (['started', 'receipt-saved', 'quarantined'].includes(record.status)) return 'authoritative-get-only';
  if (record.status === 'readback-saved') return 'settle-only';
  if (record.status === 'published') return 'terminal';
  throw new Error('unknown-submission-state');
}

export const SUBMISSION_PROTOCOL_STATES = Object.freeze([
  'prepared', 'started', 'receipt-saved', 'readback-saved', 'published', 'quarantined'
]);

/** Recovery is deliberately conservative: only a durable prepared record may authorise POST. */
export function getSubmissionRecoveryMode(state) {
  if (!state) return 'prepare';
  if (state.status === 'prepared') return 'claim-then-post';
  if (['started', 'receipt-saved', 'quarantined'].includes(state.status)) return 'authoritative-get-only';
  if (state.status === 'readback-saved') return 'settle-only';
  if (state.status === 'published') return 'terminal';
  throw new Error('unknown-submission-state');
}
