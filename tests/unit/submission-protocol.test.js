import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  createPreparedSubmission,
  createSubmissionProtocolStore,
  getSubmissionRecoveryMode,
  transitionSubmission
} from '../../src/activity-control/submission-protocol.js';

const at = '2027-01-01T10:00:00.000Z';
const identity = Object.freeze({
  dayUtc: '2027-01-01', profile: 'a', actionId: 'offline-action-1',
  jobId: 'offline-job-1', idempotencyKey: 'offline-idem-1', kind: 'ordinary-comment',
  targetId: 'post-1', contentHash: 'a'.repeat(64), reservationId: 'reserve-1'
});
const command = (type, commandId, extra = {}) => ({ type, commandId, at, ...extra });

function fixtureStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    crashAt: null,
    injectCrash(point) { this.crashAt = point; },
    sql: {
      exec(statement, ...bindings) {
        const trimmed = statement.trim().toUpperCase();
        if (/^(CREATE|DROP|ALTER)\b/u.test(trimmed)) {
          db.exec(statement);
          return [];
        }
        const stmt = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)\b/u.test(trimmed)) return stmt.all(...bindings);
        stmt.run(...bindings);
        return [];
      }
    },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      let result;
      try {
        result = callback();
        if (this.crashAt === 'before-commit') {
          this.crashAt = null;
          throw new Error('injected-crash-before-commit');
        }
        db.exec('COMMIT');
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch {}
        throw error;
      }
      if (this.crashAt === 'after-commit') {
        this.crashAt = null;
        throw new Error('injected-crash-after-commit');
      }
      return result;
    }
  };
}
function harness() {
  const storage = fixtureStorage();
  return { storage, store: createSubmissionProtocolStore(storage) };
}
function prepare(store) {
  return store.prepare(identity, { commandId: 'prepare-1', at });
}
function claim(store) {
  return store.apply(identity.actionId, command('claim-send', 'claim-1', { sendPermit: 'permit-1' }));
}
function receipt(store, outcome = 'accepted') {
  return store.apply(identity.actionId, command('record-transport', 'receipt-1', {
    transportOutcome: outcome,
    receipt: { transportOutcome: outcome, submissionResult: outcome === 'accepted' ? { accepted: true, status: 202, remoteId: 'remote-1' } : null }
  }));
}
function readback(store, visible = true, verifiedBadge = false) {
  return store.apply(identity.actionId, command('record-readback', 'readback-1', {
    proof: {
      source: 'authoritative-rendered-get',
      readbackStatusCode: 200,
      profile: identity.profile,
      kind: identity.kind,
      targetId: identity.targetId,
      contentHash: identity.contentHash,
      readbackAt: at,
      visible,
      remoteId: visible ? 'remote-1' : null,
      outcomeRef: visible ? 'outcome-1' : null,
      verifiedBadge
    }
  }));
}

test('fixture storage prepare is idempotent and immutable owner conflicts fail closed', () => {
  const { store } = harness();
  assert.equal(prepare(store).status, 'prepared');
  assert.equal(prepare(store).status, 'already-prepared');
  assert.throws(() => store.prepare({ ...identity, targetId: 'other' }, { commandId: 'prepare-2', at }),
    /conflicting-submission-owner/);
});

test('only one durable prepared-to-started transition can authorise POST', () => {
  const { store } = harness();
  prepare(store);
  const result = claim(store);
  assert.equal(result.postAllowed, true);
  assert.equal(store.get(identity.actionId).status, 'started');
  const replay = store.apply(identity.actionId, command('claim-send', 'claim-1', { sendPermit: 'permit-1' }));
  assert.equal(replay.postAllowed, false);
  assert.equal(replay.idempotent, true);
  assert.equal(getSubmissionRecoveryMode(store.get(identity.actionId)), 'authoritative-get-only');
  assert.throws(() => store.apply(identity.actionId, command('claim-send', 'claim-2', { sendPermit: 'permit-2' })),
    /send-already-claimed/);
});

test('reusing a command ID with a different send permit is a conflict, not an idempotent replay', () => {
  const { store } = harness();
  prepare(store);
  const first = store.apply(identity.actionId,
    command('claim-send', 'claim-reused', { sendPermit: 'permit-original' }));
  assert.equal(first.postAllowed, true);
  const exactReplay = store.apply(identity.actionId,
    command('claim-send', 'claim-reused', { sendPermit: 'permit-original' }));
  assert.equal(exactReplay.idempotent, true);
  assert.equal(exactReplay.postAllowed, false);
  assert.throws(() => store.apply(identity.actionId,
    command('claim-send', 'claim-reused', { sendPermit: 'permit-substituted' })),
  /command-id-conflict/u);
  assert.equal(store.get(identity.actionId).sendPermit, 'permit-original');
});

test('same command IDs reject substituted receipt and readback evidence', () => {
  const { store } = harness();
  prepare(store);
  claim(store);
  const receiptCommand = command('record-transport', 'receipt-reused', {
    transportOutcome: 'accepted',
    receipt: { transportOutcome: 'accepted',
      submissionResult: { accepted: true, status: 202, remoteId: 'remote-original' } }
  });
  assert.equal(store.apply(identity.actionId, receiptCommand).status, 'receipt-saved');
  assert.equal(store.apply(identity.actionId, receiptCommand).idempotent, true);
  assert.throws(() => store.apply(identity.actionId, command('record-transport', 'receipt-reused', {
    transportOutcome: 'accepted',
    receipt: { transportOutcome: 'accepted',
      submissionResult: { accepted: true, status: 202, remoteId: 'remote-substituted' } }
  })), /command-id-conflict/u);

  const readbackCommand = command('record-readback', 'readback-reused', {
    proof: {
      source: 'authoritative-rendered-get', readbackStatusCode: 200,
      profile: identity.profile, kind: identity.kind, targetId: identity.targetId,
      contentHash: identity.contentHash, readbackAt: at, visible: true,
      remoteId: 'remote-original', outcomeRef: 'outcome-original'
    }
  });
  assert.equal(store.apply(identity.actionId, readbackCommand).status, 'readback-saved');
  assert.equal(store.apply(identity.actionId, readbackCommand).idempotent, true);
  assert.throws(() => store.apply(identity.actionId, command('record-readback', 'readback-reused', {
    proof: {
      source: 'authoritative-rendered-get', readbackStatusCode: 200,
      profile: identity.profile, kind: identity.kind, targetId: identity.targetId,
      contentHash: identity.contentHash, readbackAt: at, visible: true,
      remoteId: 'remote-substituted', outcomeRef: 'outcome-original'
    }
  })), /command-id-conflict/u);
  assert.equal(store.get(identity.actionId).readback.remoteId, 'remote-original');
});

test('same command ID rejects substituted pre-submit no-send reason', () => {
  const { store } = harness();
  prepare(store);
  const outcome = {
    actionId: identity.actionId,
    idempotencyKey: identity.idempotencyKey,
    transportOutcome: 'not-sent',
    publicReadback: 'not-visible',
    publicReadbackEvidence: { available: false, visible: false },
    submissionEvidence: { usageReservationId: identity.reservationId },
    resolution: { state: 'not-visible' },
    recordedAt: at
  };
  const first = command('record-no-send', 'no-send-reused', {
    transportOutcome: 'not-sent', reason: 'preflight-disabled', outcome
  });
  assert.equal(store.apply(identity.actionId, first).publication, 'not-visible');
  assert.equal(store.apply(identity.actionId, first).idempotent, true);
  assert.throws(() => store.apply(identity.actionId, command('record-no-send', 'no-send-reused', {
    transportOutcome: 'not-sent', reason: 'preflight-timeout', outcome
  })), /command-id-conflict/u);
  assert.equal(store.get(identity.actionId).readback.reason, 'preflight-disabled');
});

test('crash before claim commit rolls back; crash after commit recovers GET-only', () => {
  const before = harness();
  prepare(before.store);
  before.storage.injectCrash('before-commit');
  assert.throws(() => claim(before.store), /injected-crash-before-commit/);
  const restartedBefore = createSubmissionProtocolStore(before.storage);
  assert.equal(restartedBefore.get(identity.actionId).status, 'prepared');
  assert.equal(getSubmissionRecoveryMode(restartedBefore.get(identity.actionId)), 'claim-then-post');

  const after = harness();
  prepare(after.store);
  after.storage.injectCrash('after-commit');
  assert.throws(() => claim(after.store), /injected-crash-after-commit/);
  const restartedAfter = createSubmissionProtocolStore(after.storage);
  assert.equal(restartedAfter.get(identity.actionId).status, 'started');
  assert.equal(getSubmissionRecoveryMode(restartedAfter.get(identity.actionId)), 'authoritative-get-only');
});

test('crash after external POST before receipt restarts GET-only and cannot authorise another POST', () => {
  const { store, storage } = harness();
  prepare(store);
  claim(store);
  let externalPostCount = 0;
  assert.throws(() => {
    externalPostCount += 1; // Simulated external POST after the durable claim.
    throw new Error('injected-crash-after-post-before-receipt');
  }, /injected-crash-after-post-before-receipt/);
  const restarted = createSubmissionProtocolStore(storage);
  assert.equal(getSubmissionRecoveryMode(restarted.get(identity.actionId)), 'authoritative-get-only');
  assert.equal(externalPostCount, 1);
  assert.throws(() => restarted.apply(identity.actionId, command('claim-send', 'claim-2', { sendPermit: 'permit-2' })),
    /send-already-claimed/);
});

test('transport receipt is allowlisted and crash-after-commit preserves it', () => {
  const { store, storage } = harness();
  prepare(store);
  claim(store);
  storage.injectCrash('after-commit');
  assert.throws(() => receipt(store), /injected-crash-after-commit/);
  const restarted = createSubmissionProtocolStore(storage);
  assert.equal(restarted.get(identity.actionId).status, 'receipt-saved');
  assert.equal(restarted.get(identity.actionId).receipt.transportOutcome, 'accepted');
  assert.equal(restarted.get(identity.actionId).receipt.submissionResult.status, 202);
  assert.equal(getSubmissionRecoveryMode(restarted.get(identity.actionId)), 'authoritative-get-only');
  const preparedState = createPreparedSubmission(identity, { commandId: 'bad-receipt-prepare', at });
  const startedState = transitionSubmission(preparedState, command('claim-send', 'bad-receipt-claim', {
    sendPermit: 'permit-bad-receipt'
  })).state;
  assert.throws(() => transitionSubmission(startedState, command('record-transport', 'bad-receipt', {
    transportOutcome: 'accepted', receipt: { transportOutcome: 'accepted', submissionResult: { accepted: true }, body: 'must-not-persist' }
  })), /invalid-transport-receipt/);
});

test('crash after readback commit resumes settlement only; visibility passes without badge', () => {
  const { store, storage } = harness();
  prepare(store); claim(store); receipt(store);
  storage.injectCrash('after-commit');
  assert.throws(() => readback(store, true, false), /injected-crash-after-commit/);
  const restarted = createSubmissionProtocolStore(storage);
  const saved = restarted.get(identity.actionId);
  assert.equal(saved.status, 'readback-saved');
  assert.equal(saved.readback.visible, true);
  assert.equal(saved.readback.verifiedBadge, false);
  assert.equal(getSubmissionRecoveryMode(saved), 'settle-only');
  const settled = restarted.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(settled.status, 'published');
  assert.equal(settled.publication, 'pass');
  assert.equal(settled.challengeVerified, false);
  assert.equal(getSubmissionRecoveryMode(restarted.get(identity.actionId)), 'terminal');
});

test('unknown transport plus not-visible readback stays quarantined and cannot release reservation', () => {
  const { store } = harness();
  prepare(store); claim(store); receipt(store, 'unknown-before-recovery'); readback(store, false);
  const settled = store.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(settled.status, 'quarantined');
  assert.equal(settled.slotReleased, false);
  assert.equal(getSubmissionRecoveryMode(store.get(identity.actionId)), 'authoritative-get-only');
});

test('quarantine is recoverable by a later exact rendered GET, not a second POST', () => {
  const { store } = harness();
  prepare(store); claim(store);
  store.apply(identity.actionId, command('record-transport', 'receipt-1', { transportOutcome: 'unknown-before-recovery', receipt: null }));
  store.apply(identity.actionId, command('record-readback', 'readback-1', { proof: {
    source: 'authoritative-rendered-get', readbackStatusCode: 200, profile: identity.profile,
    kind: identity.kind, targetId: identity.targetId, contentHash: identity.contentHash,
    readbackAt: at, visible: false
  }}));
  store.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(store.get(identity.actionId).status, 'quarantined');
  // A later authoritative GET can resolve the quarantined action without POST.
  store.apply(identity.actionId, command('record-readback', 'readback-2', { proof: { source: 'authoritative-rendered-get',
    readbackStatusCode: 200, profile: identity.profile, kind: identity.kind, targetId: identity.targetId,
    contentHash: identity.contentHash, readbackAt: at, visible: true, remoteId: 'remote-1', outcomeRef: 'outcome-1'
  }}));
  assert.equal(store.get(identity.actionId).status, 'readback-saved');
  assert.equal(getSubmissionRecoveryMode(store.get(identity.actionId)), 'settle-only');
  assert.throws(() => store.apply(identity.actionId, command('claim-send', 'claim-2', { sendPermit: 'permit-2' })),
    /send-already-claimed/);
});

test('missing or mismatched rendered readback cannot settle or release capacity', () => {
  const { store } = harness();
  prepare(store); claim(store);
  assert.throws(() => store.apply(identity.actionId, command('record-readback', 'readback-1', {
    proof: { readbackStatusCode: 200, profile: identity.profile, kind: identity.kind,
      targetId: identity.targetId, contentHash: identity.contentHash, readbackAt: at, visible: true,
      remoteId: 'remote-1', outcomeRef: 'outcome-1' }
  })), /readback-identity-or-time-mismatch/);
  assert.throws(() => store.apply(identity.actionId, command('settle', 'settle-1')), /settlement-requires-readback/);
});

test('settlement is idempotent and transport outcome vocabulary remains explicit', () => {
  const { store } = harness();
  prepare(store); claim(store); receipt(store); readback(store, true);
  const first = store.apply(identity.actionId, command('settle', 'settle-1'));
  const replay = store.apply(identity.actionId, command('settle', 'settle-2'));
  assert.equal(first.status, 'published');
  assert.equal(replay.status, 'published');
  assert.equal(replay.idempotent, true);
  for (const outcome of ['not-sent','rejected','accepted','timeout','disabled','unknown-before-recovery']) {
    const current = createPreparedSubmission(identity, { commandId: 'p-'+outcome, at });
    const started = transitionSubmission(current, command('claim-send','c-'+outcome,{sendPermit:'permit-'+outcome}));
    const received = transitionSubmission(started.state, command('record-transport','r-'+outcome,{
      transportOutcome: outcome,
      receipt: { transportOutcome: outcome, submissionResult: outcome === 'accepted' ? { accepted: true, status: 202, remoteId: 'remote-1' } : null }
    }));
    assert.equal(received.state.transportOutcome, outcome);
  }
});
