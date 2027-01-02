import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { applySubmissionInTransaction, createPreparedSubmission, createSubmissionProtocolStore, getSubmissionRecoveryMode, transitionSubmission } from '../../src/activity-control/submission-protocol.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  const storage = {
    db, crashAfterCommit: false, crashBeforeCommit: false,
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
        if (this.crashBeforeCommit) {
          this.crashBeforeCommit = false;
          throw new Error('injected-crash-before-commit');
        }
        db.exec('COMMIT');
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch {}
        throw error;
      }
      if (this.crashAfterCommit) {
        this.crashAfterCommit = false;
        throw new Error('injected-crash-after-commit');
      }
      return result;
    }
  };
  return storage;
}
function durableObjectSqliteFixture() {
  const storage = fixture();
  return { storage, db: storage.db };
}

const identity = Object.freeze({
  dayUtc: '2027-01-01', profile: 'a', actionId: 'action-1', jobId: 'job-1',
  idempotencyKey: 'idem-1', kind: 'ordinary-comment', targetId: 'post-1',
  contentHash: 'a'.repeat(64), reservationId: 'reservation-1'
});
const at = '2027-01-01T10:00:00.000Z';
const command = (type, commandId, extra = {}) => ({ type, commandId, at, ...extra });
function prepared(storage = fixture()) {
  const protocol = createSubmissionProtocolStore(storage);
  protocol.prepare(identity, { commandId: 'prepare-1', at });
  return { storage, protocol };
}
function reopen(ctx) { return { ...ctx, protocol: createSubmissionProtocolStore(ctx.storage) }; }
function claim(ctx, id = 'claim-1') {
  return ctx.protocol.apply(identity.actionId, command('claim-send', id, { sendPermit: 'permit-' + id }));
}
function receipt(ctx, outcome = 'accepted', id = 'receipt-1') {
  return ctx.protocol.apply(identity.actionId, command('record-transport', id, {
    transportOutcome: outcome,
    receipt: { transportOutcome: outcome, submissionResult: outcome === 'accepted'
      ? { accepted: true, status: 202, remoteId: 'remote-1' }
      : outcome === 'not-sent' ? { notSent: true }
        : outcome === 'rejected' ? { accepted: false, status: 400 }
          : outcome === 'disabled' ? { notSent: true, reason: 'public-actions-disabled' } : null }
  }));
}
function readback(ctx, visible = true, badge = false, id = 'readback-1') {
  return ctx.protocol.apply(identity.actionId, command('record-readback', id, {
    proof: { source: 'authoritative-rendered-get', readbackStatusCode: 200, profile: identity.profile, kind: identity.kind,
      targetId: identity.targetId, contentHash: identity.contentHash, visible,
      remoteId: visible ? 'remote-1' : null, outcomeRef: visible ? 'public-action-1' : null,
      verifiedBadge: badge, readbackAt: at }
  }));
}

test('SQLite-backed DO storage persists protocol across restart and injected crash', () => {
  const { storage, db } = durableObjectSqliteFixture();
  let protocol = createSubmissionProtocolStore(storage);
  const preparedResult = protocol.prepare(identity, { commandId: 'do-prepare', at });
  assert.equal(preparedResult.status, 'prepared');
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM rusty_activity_submissions').get().count, 1);
  storage.crashBeforeCommit = true;
  assert.throws(() => protocol.apply(identity.actionId, command('claim-send', 'do-claim-rollback', {
    sendPermit: 'rolled-back-permit'
  })), /injected-crash-before-commit/);
  assert.equal(protocol.get(identity.actionId).status, 'prepared');
  assert.equal(protocol.apply(identity.actionId, command('claim-send', 'do-claim', {
    sendPermit: 'do-permit'
  })).postAllowed, true);

  storage.crashAfterCommit = true;
  assert.throws(() => protocol.apply(identity.actionId, command('record-transport', 'do-receipt', {
    transportOutcome: 'accepted',
    receipt: { transportOutcome: 'accepted', submissionResult: { accepted: true, status: 202, remoteId: 'remote-do' } }
  })), /injected-crash-after-commit/);

  protocol = createSubmissionProtocolStore(storage);
  assert.equal(protocol.get(identity.actionId).status, 'receipt-saved');
  assert.throws(() => protocol.apply(identity.actionId, command('claim-send', 'do-claim-replay', {
    sendPermit: 'second-permit'
  })), /send-already-claimed/);
  protocol.apply(identity.actionId, command('record-readback', 'do-readback', {
    proof: { source: 'authoritative-rendered-get', readbackStatusCode: 200,
      profile: identity.profile, kind: identity.kind, targetId: identity.targetId,
      contentHash: identity.contentHash, visible: true, remoteId: 'remote-do',
      outcomeRef: 'public-action-do', verifiedBadge: false, readbackAt: at }
  }));
  const settled = protocol.apply(identity.actionId, command('settle', 'do-settle'));
  assert.equal(settled.status, 'published');
  assert.equal(settled.challengeVerified, false);
  assert.equal(protocol.get(identity.actionId).status, 'published');
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM rusty_activity_submissions').get().count, 1);
});
test('SQLite fixture: duplicate prepare is idempotent and immutable owner conflicts fail closed', () => {
  const ctx = prepared();
  assert.equal(ctx.protocol.prepare(identity, { commandId: 'prepare-2', at }).status, 'already-prepared');
  assert.throws(() => ctx.protocol.prepare({ ...identity, targetId: 'other' }, { commandId: 'prepare-3', at }), /conflicting-submission-owner/);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'prepared');
});

test('D1 action kinds require reservation identity only where D1 requires it', () => {
  assert.throws(() => createPreparedSubmission({ ...identity, reservationId: null }, { commandId: 'prepare-missing-reservation', at }), /reservation-kind-mismatch/);
  const post = { ...identity, actionId: 'post-action-1', jobId: 'post-job-1', kind: 'post', targetId: null, reservationId: null };
  assert.equal(createPreparedSubmission(post, { commandId: 'prepare-post', at }).identity.reservationId, null);
  assert.throws(() => createPreparedSubmission({ ...post, reservationId: 'unexpected-reservation' }, { commandId: 'prepare-post-reserved', at }), /reservation-kind-mismatch/);
});

test('durable claim is the one-way POST permit; a second claim cannot send again', () => {
  const ctx = prepared();
  assert.equal(claim(ctx).postAllowed, true);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'started');
  const repeatedPrepare = ctx.protocol.prepare(identity, { commandId: 'prepare-retry', at });
  assert.equal(repeatedPrepare.status, 'already-exists');
  assert.equal(repeatedPrepare.state.status, 'started');
  assert.throws(() => claim(ctx, 'claim-replay'), /send-already-claimed/);
});

test('crash after claim commit but before POST leaves started and prevents replay', () => {
  let ctx = prepared();
  ctx.storage.crashAfterCommit = true;
  assert.throws(() => claim(ctx), /injected-crash-after-commit/);
  const restarted = reopen(ctx);
  assert.equal(restarted.protocol.get(identity.actionId).status, 'started');
  assert.throws(() => claim(restarted, 'claim-replay'), /send-already-claimed/);
});

test('crash after POST before receipt preserves started and recovery is GET-only', () => {
  const ctx = prepared();
  assert.equal(claim(ctx).postAllowed, true);
  let simulatedPostCount = 0;
  assert.throws(() => {
    simulatedPostCount += 1; // Simulated external POST after the durable claim.
    throw new Error('injected-crash-after-post-before-receipt');
  }, /injected-crash-after-post-before-receipt/);
  const restarted = reopen(ctx);
  assert.equal(restarted.protocol.get(identity.actionId).status, 'started');
  assert.equal(getSubmissionRecoveryMode(restarted.protocol.get(identity.actionId)), 'authoritative-get-only');
  assert.throws(() => claim(restarted, 'claim-replay'), /send-already-claimed/);
  assert.equal(simulatedPostCount, 1);
});

test('D1 transport receipt is sanitized, preserves transport class, and cannot reopen POST', () => {
  const ctx = prepared(); claim(ctx);
  const saved = ctx.protocol.apply(identity.actionId, command('record-transport', 'receipt-sanitized', {
    transportOutcome: 'accepted',
    receipt: { transportOutcome: 'accepted', submissionResult: { accepted: true, status: 202, remoteId: 'remote-1', body: 'secret' } }
  }));
  assert.equal(saved.state.receipt.transportOutcome, 'accepted');
  assert.equal(saved.state.receipt.submissionResult.remoteId, 'remote-1');
  assert.equal(saved.state.receipt.submissionResult.body, undefined);
  assert.throws(() => claim(ctx, 'claim-replay'), /send-already-claimed/);

  const recovery = prepared(); claim(recovery);
  receipt(recovery, 'unknown-before-recovery');
  assert.equal(recovery.protocol.get(identity.actionId).transportOutcome, 'unknown-before-recovery');
  assert.equal(recovery.protocol.get(identity.actionId).status, 'receipt-saved');
});

test('crash after receipt before readback retains receipt-saved and never permits POST', () => {
  const ctx = prepared(); claim(ctx);
  ctx.storage.crashAfterCommit = true;
  assert.throws(() => receipt(ctx), /injected-crash-after-commit/);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'receipt-saved');
  assert.throws(() => claim(ctx, 'claim-replay'), /send-already-claimed/);
});

test('visible public readback passes publication without green badge', () => {
  const ctx = prepared(); claim(ctx); receipt(ctx); readback(ctx, true, false);
  const state = ctx.protocol.get(identity.actionId);
  assert.equal(state.status, 'readback-saved');
  assert.equal(state.readback.visible, true);
  assert.equal(state.readback.verifiedBadge, false);
  const settled = ctx.protocol.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(settled.status, 'published');
  assert.equal(settled.publication, 'pass');
  assert.equal(settled.challengeVerified, false);
});

test('crash after readback before settlement leaves settle-only state', () => {
  const ctx = prepared(); claim(ctx); receipt(ctx);
  ctx.storage.crashAfterCommit = true;
  assert.throws(() => readback(ctx), /injected-crash-after-commit/);
  const restarted = reopen(ctx);
  assert.equal(restarted.protocol.get(identity.actionId).status, 'readback-saved');
  const settled = restarted.protocol.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(settled.status, 'published');
  assert.equal(settled.postAllowed, false);
});

test('accepted but not-visible remains quarantined and keeps the capacity slot', () => {
  const ctx = prepared(); claim(ctx); receipt(ctx); readback(ctx, false);
  const result = ctx.protocol.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(result.status, 'quarantined');
  assert.equal(result.slotReleased, false);
  assert.equal(result.publication, 'uncertain');
});

test('not-sent or rejected plus authoritative not-visible releases only the slot, never resends', () => {
  for (const outcome of ['not-sent', 'rejected']) {
    const ctx = prepared(); claim(ctx); receipt(ctx, outcome); readback(ctx, false);
    const result = ctx.protocol.apply(identity.actionId, command('settle', 'settle-1'));
    assert.equal(result.status, 'quarantined');
    assert.equal(result.slotReleased, true);
    assert.equal(result.postAllowed, false);
    assert.throws(() => claim(ctx, 'claim-replay'), /send-already-claimed-or-action-not-prepared/);
  }
});

test('all transport outcomes remain distinct', () => {
  for (const outcome of ['not-sent', 'rejected', 'accepted', 'timeout', 'disabled', 'unknown-before-recovery']) {
    const ctx = prepared(); claim(ctx);
    receipt(ctx, outcome);
    assert.equal(ctx.protocol.get(identity.actionId).transportOutcome, outcome);
  }
});

test('concurrent fixture claims serialize to exactly one successful send permit', () => {
  const ctx = prepared();
  const attempts = ['claim-a', 'claim-b'].map(id => {
    try { return claim(ctx, id).postAllowed === true; } catch { return false; }
  });
  assert.equal(attempts.filter(Boolean).length, 1);
});

test('command identity is append-only and duplicate command IDs cannot change meaning', () => {
  const initial = createPreparedSubmission(identity, { commandId: 'prepare-1', at });
  const claimed = transitionSubmission(initial, command('claim-send', 'claim-1', { sendPermit: 'permit-1' })).state;
  const exactReplay = transitionSubmission(claimed, command('claim-send', 'claim-1', { sendPermit: 'permit-1' }));
  assert.equal(exactReplay.result.idempotent, true);
  assert.equal(exactReplay.result.postAllowed, false);
  assert.throws(() => transitionSubmission(claimed,
    command('claim-send', 'claim-1', { sendPermit: 'different' })), /command-id-conflict/);
  assert.throws(() => transitionSubmission(claimed,
    command('record-transport', 'claim-1', { transportOutcome: 'accepted' })), /command-id-conflict/);
});

test('crash before the protocol transaction commit rolls back the state transition', () => {
  const ctx = prepared();
  ctx.storage.crashBeforeCommit = true;
  assert.throws(() => claim(ctx), /injected-crash-before-commit/);
  ctx.protocol = createSubmissionProtocolStore(ctx.storage);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'prepared');
  assert.equal(claim(ctx).postAllowed, true);
});

test('crash after settlement commit survives store restart and settlement replay is idempotent', () => {
  const ctx = prepared(); claim(ctx); receipt(ctx); readback(ctx, true, false);
  const settle = command('settle', 'settle-after-crash');
  ctx.storage.crashAfterCommit = true;
  assert.throws(() => ctx.protocol.apply(identity.actionId, settle), /injected-crash-after-commit/);
  ctx.protocol = createSubmissionProtocolStore(ctx.storage);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'published');
  const replay = ctx.protocol.apply(identity.actionId, settle);
  assert.equal(replay.status, 'published');
  assert.equal(replay.idempotent, true);
  assert.equal(replay.postAllowed, false);
});


test('settlement replay is idempotent even with a new command ID and never duplicates accounting', () => {
  const ctx = prepared(); claim(ctx); receipt(ctx); readback(ctx, true, false);
  const first = ctx.protocol.apply(identity.actionId, command('settle', 'settle-first'));
  const second = ctx.protocol.apply(identity.actionId, command('settle', 'settle-replay'));
  assert.equal(first.status, 'published');
  assert.equal(second.status, 'published');
  assert.equal(second.idempotent, true);
  assert.equal(ctx.protocol.get(identity.actionId).events.filter(event => event.type === 'settle').length, 1);
});


test('definitive not-sent original post keeps its daily attempt slot reserved', () => {
  const post = { ...identity, actionId: 'post-action-1', jobId: 'post-job-1', kind: 'post', targetId: null, reservationId: null };
  const protocol = createSubmissionProtocolStore(fixture());
  protocol.prepare(post, { commandId: 'post-prepare', at });
  protocol.apply(post.actionId, command('claim-send', 'post-claim', { sendPermit: 'post-permit' }));
  protocol.apply(post.actionId, command('record-transport', 'post-receipt', {
    transportOutcome: 'not-sent', receipt: { transportOutcome: 'not-sent', submissionResult: { notSent: true } }
  }));
  protocol.apply(post.actionId, command('record-readback', 'post-readback', {
    proof: { source: 'authoritative-rendered-get', readbackStatusCode: 200, profile: 'a', kind: 'post',
      targetId: null, contentHash: post.contentHash, visible: false, readbackAt: at }
  }));
  const result = protocol.apply(post.actionId, command('settle', 'post-settle'));
  assert.equal(result.status, 'quarantined');
  assert.equal(result.publication, 'not-visible');
  assert.equal(result.slotReleased, false);
});


test('D1 prepared no-send completion closes without POST and releases only a reserved comment slot', () => {
  const ctx = prepared();
  const noSend = ctx.protocol.apply(identity.actionId, command('record-no-send', 'deadline-no-send', {
    transportOutcome: 'not-sent', reason: 'logical-heartbeat-deadline-before-public-submit',
    outcome: { actionId: identity.actionId, idempotencyKey: identity.idempotencyKey, transportOutcome: 'not-sent',
      publicReadback: 'not-visible', publicReadbackEvidence: { available: false, visible: false },
      submissionEvidence: { usageReservationId: identity.reservationId },
      resolution: { state: 'not-visible', retryable: true }, recordedAt: at }
  }));
  assert.equal(noSend.status, 'readback-saved');
  assert.equal(noSend.postAllowed, false);
  assert.equal(noSend.state.startedAt, null);
  assert.equal(noSend.state.readback.source, 'pre-submit-gate');
  assert.equal(noSend.state.readback.visible, false);
  const settled = ctx.protocol.apply(identity.actionId, command('settle', 'deadline-settle'));
  assert.equal(settled.status, 'quarantined');
  assert.equal(settled.publication, 'not-visible');
  assert.equal(settled.slotReleased, true);
  assert.throws(() => claim(ctx, 'claim-after-no-send'), /send-already-claimed-or-action-not-prepared/);
});

test('prepared no-send cannot be used after a POST claim or with an accepted transport', () => {
  const ctx = prepared(); claim(ctx);
  assert.throws(() => ctx.protocol.apply(identity.actionId, command('record-no-send', 'invalid-after-start', {
    transportOutcome: 'not-sent', reason: 'too-late'
  })), /pre-submit-no-send-requires-prepared/);
  const fresh = prepared();
  assert.throws(() => fresh.protocol.apply(identity.actionId, command('record-no-send', 'invalid-accepted', {
    transportOutcome: 'accepted', reason: 'invalid'
  })), /pre-submit-no-send-outcome-invalid/);
});


test('transaction-internal submission apply joins an outer Activity-Control transaction', () => {
  const ctx = prepared();
  const claimCommand = command('claim-send', 'atomic-claim-send', { sendPermit: 'atomic-send-permit' });

  // The primitive must not open a nested transaction, and its write must roll
  // back with the outer action/reservation transaction on an injected crash.
  ctx.storage.crashBeforeCommit = true;
  assert.throws(() => ctx.storage.transactionSync(() =>
    applySubmissionInTransaction(ctx.storage, identity.actionId, claimCommand)
  ), /injected-crash-before-commit/u);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'prepared');

  const started = ctx.storage.transactionSync(() =>
    applySubmissionInTransaction(ctx.storage, identity.actionId, claimCommand)
  );
  assert.equal(started.status, 'started');
  assert.equal(started.postAllowed, true);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'started');

  // An exact replay inside another outer transaction never grants a second POST.
  const replay = ctx.storage.transactionSync(() =>
    applySubmissionInTransaction(ctx.storage, identity.actionId, claimCommand)
  );
  assert.equal(replay.idempotent, true);
  assert.equal(replay.postAllowed, false);
});
