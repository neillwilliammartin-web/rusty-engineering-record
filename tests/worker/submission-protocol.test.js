import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { transitionSubmission, getSubmissionRecoveryMode } from '../../src/activity-control/submission-protocol.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE submission_fixture (action_id TEXT PRIMARY KEY, owner_json TEXT NOT NULL, state TEXT NOT NULL, record_json TEXT NOT NULL)`);
  return {
    db,
    get(id) {
      const row = db.prepare('SELECT record_json FROM submission_fixture WHERE action_id=?').get(id);
      return row ? JSON.parse(row.record_json) : null;
    },
    apply(id, event, crashAfterCommit = false) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const current = this.get(id), next = transitionSubmission(current, event);
        if (current) db.prepare('UPDATE submission_fixture SET state=?,record_json=? WHERE action_id=?').run(next.state, JSON.stringify(next), id);
        else db.prepare('INSERT INTO submission_fixture(action_id,owner_json,state,record_json) VALUES(?,?,?,?)').run(id, JSON.stringify(next.owner), next.state, JSON.stringify(next));
        db.exec('COMMIT');
        if (crashAfterCommit) throw new Error('injected-crash-after-commit');
        return next;
      } catch (error) { try { db.exec('ROLLBACK'); } catch {} throw error; }
    }
  };
}
const owner = Object.freeze({ dayUtc: '2027-01-01', profile: 'a', actionId: 'act-1', jobId: 'job-1',
  idempotencyKey: 'idem-1', kind: 'comment', targetId: 'post-1', contentHash: 'a'.repeat(64), reservationId: 'reserve-1' });
const at = '2027-01-01T10:00:00.000Z';
const prepare = (s = fixture()) => (s.apply(owner.actionId, { type: 'prepare', owner, at }), s);
const claim = s => (s.apply(owner.actionId, { type: 'claim', owner, heartbeatId: 'hb-1', claimToken: 'claim-1', at }), s);
const receipt = (s, transportOutcome = 'accepted') => (s.apply(owner.actionId, { type: 'receipt', claimToken: 'claim-1',
  receipt: { transportOutcome, httpStatus: 202, remoteId: 'remote-1', recordedAt: at } }), s);
const readback = (s, visible = true, verifiedBadge = false) => (s.apply(owner.actionId, { type: 'readback', claimToken: 'claim-1',
  proof: { source: 'authoritative-rendered-get', httpStatus: 200, visible, verifiedBadge, remoteId: visible ? 'remote-1' : null, checkedAt: at } }), s);

test('fixture storage: duplicate prepare is idempotent; conflicting owner is rejected', () => {
  const s = prepare(), first = s.get(owner.actionId);
  assert.deepEqual(s.apply(owner.actionId, { type: 'prepare', owner, at }), first);
  assert.throws(() => s.apply(owner.actionId, { type: 'prepare', owner: { ...owner, targetId: 'other' }, at }), /conflicting-submission-owner/);
});
test('only a durable prepared-to-started claim is eligible to cross the POST boundary', () => {
  const s = prepare();
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'claim-then-post');
  claim(s);
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'authoritative-get-only');
  assert.throws(() => s.apply(owner.actionId, { type: 'claim', owner, heartbeatId: 'hb-2', claimToken: 'claim-2', at }), /already-started-no-repost/);
});
test('crash after claim commit recovers GET-only and cannot create another POST permit', () => {
  const s = prepare();
  assert.throws(() => s.apply(owner.actionId, { type: 'claim', owner, heartbeatId: 'hb-1', claimToken: 'claim-1', at }, true), /injected-crash/);
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'authoritative-get-only');
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)) === 'claim-then-post' ? 2 : 1, 1);
});
test('crash after POST before receipt preserves started and forces GET-only reconciliation', () => {
  const s = claim(prepare());
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'authoritative-get-only');
  assert.throws(() => s.apply(owner.actionId, { type: 'receipt', claimToken: 'wrong',
    receipt: { transportOutcome: 'accepted', recordedAt: at } }), /claim-token-mismatch/);
  assert.equal(s.get(owner.actionId).state, 'started');
});
test('receipt allowlist excludes arbitrary body/secrets and replay cannot claim again', () => {
  const s = receipt(claim(prepare()));
  assert.equal(s.get(owner.actionId).state, 'receipt-saved');
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'authoritative-get-only');
  assert.throws(() => s.apply(owner.actionId, { type: 'receipt', claimToken: 'claim-1',
    receipt: { transportOutcome: 'accepted', body: 'secret', recordedAt: at } }), /field-not-allowed/);
  assert.throws(() => s.apply(owner.actionId, { type: 'claim', owner, heartbeatId: 'hb-1', claimToken: 'claim-2', at }), /already-started-no-repost/);
});
test('visible publication passes without green badge; challenge metadata stays separate', () => {
  const s = readback(receipt(claim(prepare())), true, false), record = s.get(owner.actionId);
  assert.equal(record.readback.visible, true);
  assert.equal(record.readback.verifiedBadge, false);
  assert.equal(record.state, 'readback-saved');
  assert.equal(getSubmissionRecoveryMode(record), 'settle-only');
});
test('missing or contradictory readback cannot settle; uncertain action remains quarantined', () => {
  const s = receipt(claim(prepare()));
  assert.throws(() => s.apply(owner.actionId, { type: 'readback', claimToken: 'claim-1', proof: { visible: true } }), /authoritative-readback-required/);
  s.apply(owner.actionId, { type: 'quarantine', reason: 'readback unavailable', at });
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'authoritative-get-only');
  assert.throws(() => s.apply(owner.actionId, { type: 'settle', at }), /settlement-requires/);
});
test('settlement is reservation-bound and idempotent', () => {
  const s = readback(receipt(claim(prepare())));
  const settled = s.apply(owner.actionId, { type: 'settle', at });
  assert.equal(settled.settlement.reservationId, owner.reservationId);
  assert.equal(settled.settlement.outcome, 'published');
  assert.deepEqual(s.apply(owner.actionId, { type: 'settle', at }), settled);
  assert.equal(s.get(owner.actionId).history.filter(x => x.type === 'settled').length, 1);
});
test('crash after receipt and after readback resumes GET-only then settle-only', () => {
  const s = claim(prepare());
  assert.throws(() => s.apply(owner.actionId, { type: 'receipt', claimToken: 'claim-1',
    receipt: { transportOutcome: 'accepted', httpStatus: 202, recordedAt: at } }, true), /injected-crash/);
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'authoritative-get-only');
  assert.throws(() => s.apply(owner.actionId, { type: 'readback', claimToken: 'claim-1',
    proof: { source: 'authoritative-rendered-get', httpStatus: 200, visible: true, checkedAt: at } }, true), /injected-crash/);
  assert.equal(getSubmissionRecoveryMode(s.get(owner.actionId)), 'settle-only');
});
test('transport outcomes preserve not-sent, rejected, accepted, timeout and unknown evidence', () => {
  for (const outcome of ['not-sent', 'rejected', 'accepted', 'timeout', 'unknown']) {
    const s = receipt(claim(prepare()), outcome);
    assert.equal(s.get(owner.actionId).receipt.transportOutcome, outcome);
  }
});
test('wrong claim token and mismatched owner cannot advance protocol', () => {
  const s = prepare();
  assert.throws(() => s.apply(owner.actionId, { type: 'claim', owner: { ...owner, jobId: 'other' },
    heartbeatId: 'hb-1', claimToken: 'claim-1', at }), /owner-mismatch/);
  claim(s);
  assert.throws(() => s.apply(owner.actionId, { type: 'receipt', claimToken: 'other',
    receipt: { transportOutcome: 'accepted', recordedAt: at } }), /claim-token-mismatch/);
});
test('fixture transaction rollback before commit leaves no prepared record', () => {
  const s = fixture();
  assert.throws(() => {
    s.db.exec('BEGIN IMMEDIATE');
    try {
      const next = transitionSubmission(null, { type: 'prepare', owner, at });
      s.db.prepare('INSERT INTO submission_fixture(action_id,owner_json,state,record_json) VALUES(?,?,?,?)')
        .run(owner.actionId, JSON.stringify(next.owner), next.state, JSON.stringify(next));
      throw new Error('injected-crash-before-commit');
    } catch (error) { s.db.exec('ROLLBACK'); throw error; }
  }, /injected-crash-before-commit/);
  assert.equal(s.get(owner.actionId), null);
});
