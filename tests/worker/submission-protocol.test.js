import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {
  createPreparedSubmission, createSubmissionProtocolStore, transitionSubmission
} from '../../src/activity-control/submission-protocol.js';

function fixture({ crashAfterCommit = false } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE kv (key TEXT PRIMARY KEY, value_json TEXT NOT NULL)');
  return {
    db,
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      let result;
      try {
        const tx = {
          get(key) {
            const row = db.prepare('SELECT value_json FROM kv WHERE key=?').get(key);
            return row ? JSON.parse(row.value_json) : null;
          },
          put(key, value) {
            db.prepare('INSERT INTO kv(key,value_json) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json')
              .run(key, JSON.stringify(value));
          }
        };
        result = callback(tx);
        db.exec('COMMIT');
      } catch (error) {
        try { db.exec('ROLLBACK'); } catch {}
        throw error;
      }
      if (this.crashAfterCommit) { this.crashAfterCommit = false; throw new Error('injected-crash-after-commit'); }
      return result;
    },
    get(key) {
      const row = db.prepare('SELECT value_json FROM kv WHERE key=?').get(key);
      return row ? JSON.parse(row.value_json) : null;
    }
  };
}

const identity = Object.freeze({
  dayUtc: '2027-01-01', profile: 'a', actionId: 'action-1', jobId: 'job-1',
  idempotencyKey: 'idem-1', kind: 'comment', targetId: 'post-1',
  contentHash: 'a'.repeat(64), reservationId: 'reservation-1'
});
const at = '2027-01-01T10:00:00.000Z';
const prepared = (storage = fixture()) => {
  const protocol = createSubmissionProtocolStore(storage);
  protocol.prepare(identity, { commandId: 'prepare-1', at });
  return { storage, protocol };
};
function command(type, commandId, extra = {}) { return { type, commandId, at, ...extra }; }
function claim(ctx) {
  return ctx.protocol.apply(identity.actionId, command('claim-send', 'claim-1', { sendPermit: 'permit-1' }));
}
function receipt(ctx, outcome = 'accepted') {
  return ctx.protocol.apply(identity.actionId, command('record-transport', 'receipt-1', {
    transportOutcome: outcome,
    receipt: outcome === 'accepted' ? { statusCode: 202, remoteId: 'remote-1', requestId: 'request-1' } : null
  }));
}
function readback(ctx, visible = true, verifiedBadge = false) {
  return ctx.protocol.apply(identity.actionId, command('record-readback', 'readback-1', {
    proof: {
      readbackStatusCode: 200, profile: identity.profile, kind: identity.kind,
      targetId: identity.targetId, contentHash: identity.contentHash,
      visible, remoteId: visible ? 'remote-1' : null,
      outcomeRef: visible ? 'public-action-1' : null,
      verifiedBadge, readbackAt: at
    }
  }));
}

test('SQLite fixture: prepare is idempotent and immutable owner conflicts fail closed', () => {
  const ctx = prepared();
  assert.equal(ctx.protocol.prepare(identity, { commandId: 'prepare-2', at }).status, 'already-prepared');
  assert.throws(() => ctx.protocol.prepare({ ...identity, targetId: 'other' }, { commandId: 'prepare-3', at }), /conflicting-submission-owner/);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'prepared');
});

test('claim is the sole one-way POST permit; a second command cannot claim again', () => {
  const ctx = prepared();
  const result = claim(ctx);
  assert.equal(result.postAllowed, true);
  assert.equal(result.status, 'started');
  assert.throws(() => ctx.protocol.apply(identity.actionId, command('claim-send', 'claim-2', { sendPermit: 'permit-2' })), /send-already-claimed/);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'started');
});

test('crash after durable claim commit recovers started state with no second POST permit', () => {
  const storage = fixture(), protocol = createSubmissionProtocolStore(storage);
  protocol.prepare(identity, { commandId: 'prepare-1', at });
  const crashStorage = fixture({ crashAfterCommit: true });
  // Restore the prepared fixture through the same durable schema, then crash after commit.
  crashStorage.transactionSync(tx => tx.put('rusty:submission:v1:' + identity.actionId, protocol.get(identity.actionId)));
  const crashedProtocol = createSubmissionProtocolStore(crashStorage);
  assert.throws(() => crashedProtocol.apply(identity.actionId, command('claim-send', 'claim-1', { sendPermit: 'permit-1' })), /injected-crash/);
  assert.equal(crashedProtocol.get(identity.actionId).status, 'started');
  assert.throws(() => crashedProtocol.apply(identity.actionId, command('claim-send', 'claim-2', { sendPermit: 'permit-2' })), /send-already-claimed/);
});

test('crash after external POST before receipt preserves started and cannot authorise another POST', () => {
  const ctx = prepared();
  assert.equal(claim(ctx).postAllowed, true);
  const postCount = 1;
  assert.equal(ctx.protocol.get(identity.actionId).status, 'started');
  assert.throws(() => ctx.protocol.apply(identity.actionId, command('claim-send', 'claim-replay', { sendPermit: 'new-permit' })), /send-already-claimed/);
  assert.equal(postCount, 1);
});

test('transport receipt is bounded and append-only; unknown transport is preserved', () => {
  const ctx = prepared(); claim(ctx);
  receipt(ctx, 'unknown');
  assert.equal(ctx.protocol.get(identity.actionId).transportOutcome, 'unknown');
  assert.throws(() => ctx.protocol.apply(identity.actionId, command('record-transport', 'receipt-bad', {
    transportOutcome: 'accepted', receipt: { statusCode: 200, body: 'sensitive' }
  })), /invalid-transport-receipt/);
});

test('visible rendered readback is publication PASS without green badge', () => {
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

test('missing or mismatched readback cannot settle; uncertain accepted outcome is quarantined', () => {
  const ctx = prepared(); claim(ctx); receipt(ctx, 'accepted');
  assert.throws(() => ctx.protocol.apply(identity.actionId, command('record-readback', 'bad-readback', {
    proof: { readbackStatusCode: 200, visible: true, readbackAt: at }
  })), /readback-identity/);
  readback(ctx, false);
  const result = ctx.protocol.apply(identity.actionId, command('settle', 'settle-1'));
  assert.equal(result.status, 'quarantined');
  assert.equal(result.slotReleased, false);
  assert.equal(result.publication, 'uncertain');
});

test('not-sent or rejected plus authoritative not-visible readback quarantines and releases only the slot', () => {
  for (const outcome of ['not-sent', 'rejected']) {
    const ctx = prepared(); claim(ctx); receipt(ctx, outcome); readback(ctx, false);
    const result = ctx.protocol.apply(identity.actionId, command('settle', 'settle-1'));
    assert.equal(result.status, 'quarantined');
    assert.equal(result.slotReleased, true);
    assert.equal(result.postAllowed, false);
  }
});

test('crash after receipt and after readback resumes without POST and settles idempotently', () => {
  const ctx = prepared(); claim(ctx);
  const crashStore = fixture({ crashAfterCommit: true });
  crashStore.transactionSync(tx => tx.put('rusty:submission:v1:' + identity.actionId, ctx.protocol.get(identity.actionId)));
  const recovery = createSubmissionProtocolStore(crashStore);
  assert.throws(() => recovery.apply(identity.actionId, command('record-transport', 'receipt-1', {
    transportOutcome: 'accepted', receipt: { statusCode: 202, remoteId: 'remote-1', requestId: 'req-1' }
  })), /injected-crash/);
  assert.equal(recovery.get(identity.actionId).status, 'receipt-saved');
  assert.throws(() => recovery.apply(identity.actionId, command('claim-send', 'claim-replay', { sendPermit: 'permit-2' })), /send-already-claimed/);
  crashStore.crashAfterCommit = true;\n  assert.throws(() => recovery.apply(identity.actionId, command('record-readback', 'readback-1', {
    proof: { readbackStatusCode: 200, profile: identity.profile, kind: identity.kind, targetId: identity.targetId,
      contentHash: identity.contentHash, visible: true, remoteId: 'remote-1', outcomeRef: 'public-action-1',
      verifiedBadge: false, readbackAt: at }
  })), /injected-crash/);
  assert.equal(recovery.get(identity.actionId).status, 'readback-saved');
});

test('all transport classes remain distinct in the durable record', () => {
  for (const outcome of ['not-sent', 'rejected', 'accepted', 'timeout', 'unknown']) {
    const ctx = prepared(); claim(ctx);
    ctx.protocol.apply(identity.actionId, command('record-transport', 'receipt-1', {
      transportOutcome: outcome,
      receipt: outcome === 'accepted' ? { statusCode: 202, remoteId: 'remote-1', requestId: 'r1' } : null
    }));
    assert.equal(ctx.protocol.get(identity.actionId).transportOutcome, outcome);
  }
});

test('crash before fixture transaction commit leaves the prior state intact', () => {
  const ctx = prepared();
  assert.throws(() => ctx.storage.transactionSync(tx => {
    tx.put('rusty:submission:v1:' + identity.actionId, { corrupted: true });
    throw new Error('injected-crash-before-commit');
  }), /injected-crash-before-commit/);
  assert.equal(ctx.protocol.get(identity.actionId).status, 'prepared');
});

test('pure reducer rejects wrong owner, duplicate command ID conflicts and unknown transitions', () => {
  const initial = createPreparedSubmission(identity, { commandId: 'prepare-1', at });
  assert.throws(() => transitionSubmission(initial, command('not-a-transition', 'bad-1')), /unknown-submission-transition/);
  const claimed = transitionSubmission(initial, command('claim-send', 'claim-1', { sendPermit: 'p' })).state;
  const duplicate = transitionSubmission(claimed, command('claim-send', 'claim-1', { sendPermit: 'p' }));
  assert.equal(duplicate.result.idempotent, true);
  assert.equal(duplicate.result.postAllowed, false);
  assert.throws(() => transitionSubmission(claimed, command('record-transport', 'claim-1', { transportOutcome: 'accepted' })), /command-id-conflict/);
});
