const STORAGE_PREFIX = 'rusty:submission:v1:';
const TERMINAL_STATES = new Set(['published']);
const TRANSPORTS = new Set(['accepted', 'not-sent', 'rejected', 'timeout', 'disabled', 'unknown-before-recovery']);
import { createPublicActionSubmissionReceipt } from '../domain/public-action-submission.js';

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
  const kind = required(identity.kind, 'kind', 32);
  const allowedKinds = new Set(['ordinary-comment', 'notification-reply', 'thread-participation', 'post']);
  if (!allowedKinds.has(kind) || (kind === 'post' && profile !== 'a')) {
    throw new Error('invalid-action-kind-or-profile');
  }
  const reservationId = identity.reservationId == null ? null : required(identity.reservationId, 'reservation-id', 256);
  if ((kind === 'post' && reservationId !== null) || (kind !== 'post' && reservationId === null)) {
    throw new Error('reservation-kind-mismatch');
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
    reservationId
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

function validateReceipt(receipt, transportOutcome) {
  const input = receipt ?? { transportOutcome, submissionResult: null };
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('invalid-transport-receipt');
  const allowed = new Set(['transportOutcome', 'submissionResult']);
  if (Object.keys(input).some(key => !allowed.has(key))) throw new Error('invalid-transport-receipt');
  if (input.transportOutcome !== transportOutcome) throw new Error('transport-receipt-outcome-mismatch');
  return createPublicActionSubmissionReceipt(input);
}

function commandReplaySignature(current, command, at) {
  switch (command.type) {
    case 'claim-send':
      return JSON.stringify(['claim-send', at, command.sendPermit ?? null]);
    case 'record-transport': {
      const receipt = validateReceipt(command.receipt, command.transportOutcome);
      return JSON.stringify(['record-transport', at, command.transportOutcome, receipt]);
    }
    case 'record-no-send': {
      const outcome = command.outcome ?? {};
      return JSON.stringify([
        'record-no-send', at, command.transportOutcome, command.reason,
        outcome.actionId ?? null, outcome.idempotencyKey ?? null,
        outcome.transportOutcome ?? null, outcome.publicReadback ?? null,
        outcome.publicReadbackEvidence?.available ?? null,
        outcome.publicReadbackEvidence?.visible ?? null,
        outcome.submissionEvidence?.usageReservationId ?? null,
        outcome.resolution?.state ?? null, outcome.recordedAt ?? null
      ]);
    }
    case 'record-readback':
      return JSON.stringify(['record-readback', at,
        validateReadback(current.identity, command.proof, at)]);
    case 'settle':
      return JSON.stringify(['settle', at]);
    default:
      return JSON.stringify([command.type, at]);
  }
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
  const at = required(command.at, 'transition-time', 40);
  if (!Number.isFinite(Date.parse(at)) || new Date(Date.parse(at)).toISOString() !== at) throw new Error('invalid-transition-time');
  const signature = commandReplaySignature(current, command, at);
  if (current.events.some(event => event.commandId === commandId)) {
    const prior = current.events.find(event => event.commandId === commandId);
    if (prior.type !== command.type || prior.commandSignature !== signature) {
      throw new Error('command-id-conflict');
    }
    return { state: clone(current), result: { status: current.status, idempotent: true, postAllowed: false } };
  }
  const base = { commandId, at, type: command.type, commandSignature: signature };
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
      const receipt = validateReceipt(command.receipt, transport);
      if (transport === 'accepted' && !receipt?.submissionResult) throw new Error('accepted-transport-requires-receipt');
      next = append({ ...current, status: 'receipt-saved', transportOutcome: transport, receipt, receiptAt: at }, { ...base, transportOutcome: transport, receipt });
      result = { status: 'receipt-saved', postAllowed: false };
      break;
    }
    case 'record-no-send': {
      if (current.status !== 'prepared') throw new Error('pre-submit-no-send-requires-prepared');
      const transport = required(command.transportOutcome, 'transport-outcome', 40);
      if (!['not-sent', 'disabled'].includes(transport)) throw new Error('pre-submit-no-send-outcome-invalid');
      const reason = required(command.reason, 'no-send-reason', 64);
      if (!/^[a-z0-9][a-z0-9_-]{0,63}$/u.test(reason)) throw new Error('invalid-no-send-reason');
      const outcome = command.outcome;
      if (!outcome || typeof outcome !== 'object' || Array.isArray(outcome) ||
          outcome.actionId !== current.identity.actionId ||
          outcome.idempotencyKey !== current.identity.idempotencyKey ||
          outcome.transportOutcome !== transport || outcome.resolution?.state !== 'not-visible' ||
          outcome.publicReadback !== 'not-visible' ||
          outcome.publicReadbackEvidence?.available !== false ||
          outcome.publicReadbackEvidence?.visible !== false ||
          (outcome.submissionEvidence?.usageReservationId ?? null) !== current.identity.reservationId ||
          typeof outcome.recordedAt !== 'string' || !Number.isFinite(Date.parse(outcome.recordedAt)) ||
          Date.parse(outcome.recordedAt) > Date.parse(at)) {
        throw new Error('pre-submit-no-send-outcome-evidence-mismatch');
      }
      const outcomeEvidence = Object.freeze({
        actionId: outcome.actionId,
        idempotencyKey: outcome.idempotencyKey,
        transportOutcome: outcome.transportOutcome,
        publicReadback: 'not-visible',
        publicReadbackEvidence: Object.freeze({ available: false, visible: false }),
        submissionEvidence: Object.freeze({ usageReservationId: outcome.submissionEvidence?.usageReservationId ?? null }),
        resolution: Object.freeze({ state: 'not-visible' }),
        recordedAt: outcome.recordedAt
      });
      const proof = Object.freeze({ source: 'pre-submit-gate', visible: false, readbackStatusCode: null, reason, readbackAt: at, outcomeRecordedAt: outcomeEvidence.recordedAt });
      next = append({ ...current, status: 'readback-saved', transportOutcome: transport, receipt: null, receiptAt: null, readback: proof, readbackAt: at },
        { ...base, transportOutcome: transport, readback: proof, outcome: outcomeEvidence });
      result = { status: 'readback-saved', publication: 'not-visible', postAllowed: false };
      break;
    }
    case 'record-readback': {
      if (!['started', 'receipt-saved', 'quarantined'].includes(current.status)) throw new Error('readback-requires-started-or-receipt');
      const proof = validateReadback(current.identity, command.proof, at);
      if (Date.parse(proof.readbackAt) < Date.parse(current.startedAt)) throw new Error('readback-before-send-claim');
      const transportOutcome = current.transportOutcome ?? 'unknown-before-recovery';
      next = append({ ...current, status: 'readback-saved', transportOutcome, readback: proof, readbackAt: at }, { ...base, transportOutcome, readback: proof });
      result = { status: 'readback-saved', postAllowed: false };
      break;
    }
    case 'settle': {
      if (current.status !== 'readback-saved') throw new Error('settlement-requires-readback');
      const visible = current.readback?.visible === true;
      const definitiveNoSend = !visible && ['not-sent', 'rejected', 'disabled'].includes(current.transportOutcome);
      const releasable = definitiveNoSend && current.identity.kind !== 'post' && current.identity.reservationId !== null;
      if (!visible && !definitiveNoSend) {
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
        next = append({ ...current, status: 'quarantined', slotReleased: releasable, publication: 'not-visible' }, { ...base, publication: 'not-visible', slotReleased: releasable });
        result = { status: 'quarantined', slotReleased: releasable, publication: 'not-visible', postAllowed: false };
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

export function readSubmissionInTransaction(storage, actionId) {
  const id = required(actionId, 'action-id', 128);
  const row = queryOne(storage, 'SELECT record_json FROM rusty_activity_submissions WHERE action_id=?', id);
  return row ? clone(JSON.parse(row.record_json)) : null;
}

export function applySubmissionInTransaction(storage, actionId, command) {
  const id = required(actionId, 'action-id', 128);
  const current = readSubmissionInTransaction(storage, id);
  if (!current) throw new Error('submission-not-found');
  const transitioned = transitionSubmission(current, command);
  if (transitioned.state !== current) {
    storage.sql.exec(
      'UPDATE rusty_activity_submissions SET status=?,record_json=? WHERE action_id=?',
      transitioned.state.status, JSON.stringify(transitioned.state), id
    );
  }
  return { ...transitioned.result, state: clone(transitioned.state) };
}

function queryRows(storage, statement, ...bindings) {
  return Array.from(storage.sql.exec(statement, ...bindings));
}

function queryOne(storage, statement, ...bindings) {
  return queryRows(storage, statement, ...bindings)[0] ?? null;
}

export function createSubmissionProtocolStore(storage) {
  if (!storage || typeof storage.transactionSync !== 'function' ||
      typeof storage.sql?.exec !== 'function') {
    throw new TypeError('durable-object-sqlite-storage-required');
  }
  storage.sql.exec(
    'CREATE TABLE IF NOT EXISTS rusty_activity_submissions (' +
    'action_id TEXT PRIMARY KEY, owner_json TEXT NOT NULL, status TEXT NOT NULL, record_json TEXT NOT NULL)'
  );
  return Object.freeze({
    prepare(identity, options) {
      const state = createPreparedSubmission(identity, options);
      return storage.transactionSync(() => {
        const existing = queryOne(storage,
          'SELECT owner_json, status, record_json FROM rusty_activity_submissions WHERE action_id=?',
          state.identity.actionId);
        if (existing) {
          const existingState = JSON.parse(existing.record_json);
          if (!sameIdentity(existingState.identity, state.identity)) throw new Error('conflicting-submission-owner');
          return {
            status: existingState.status === 'prepared' ? 'already-prepared' : 'already-exists',
            state: clone(existingState)
          };
        }
        storage.sql.exec(
          'INSERT INTO rusty_activity_submissions(action_id,owner_json,status,record_json) VALUES(?,?,?,?)',
          state.identity.actionId, JSON.stringify(state.identity), state.status, JSON.stringify(state)
        );
        return { status: 'prepared', state: clone(state) };
      });
    },
    get(actionId) {
      return storage.transactionSync(() => readSubmissionInTransaction(storage, actionId));
    },
    apply(actionId, command) {
      return storage.transactionSync(() => applySubmissionInTransaction(storage, actionId, command));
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
