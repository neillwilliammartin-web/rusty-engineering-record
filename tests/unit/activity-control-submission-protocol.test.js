import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSubmissionProtocolStore,
  SUBMISSION_PROTOCOL_STATES
} from '../../src/activity-control/submission-protocol.js';

class FixtureStorage {
  constructor() {
    this.rows = new Map();
    this.failNext = null;
  }
  get(key) { return structuredClone(this.rows.get(key)); }
  put(key, value) { this.rows.set(key, structuredClone(value)); }
  transactionSync(callback) {
    const working = new Map([...this.rows].map(([key, value]) => [key, structuredClone(value)]));
    const tx = {
      get: key => structuredClone(working.get(key)),
      put: (key, value) => working.set(key, structuredClone(value))
    };
    const result = callback(tx);
    if (this.failNext === 'before-commit') {
      this.failNext = null;
      throw new Error('fixture-crash-before-commit');
    }
    this.rows = working;
    if (this.failNext === 'after-commit') {
      this.failNext = null;
      throw new Error('fixture-crash-after-commit');
    }
    return result;
  }
}

const at = n => new Date(Date.parse('2027-01-01T12:00:00.000Z') + n * 1000).toISOString();
const identity = overrides => ({
  dayUtc: '2027-01-01',
  profile: 'a',
  actionId: 'action-001',
  jobId: 'job-001',
  idempotencyKey: 'job-001:action:1',
  kind: 'comment',
  targetId: 'thread-001',
  contentHash: 'a'.repeat(64),
  reservationId: 'reserve-001',
  ...overrides
});
const proof = overrides => ({
  visible: true,
  readbackStatusCode: 200,
  profile: 'a',
  kind: 'comment',
  targetId: 'thread-001',
  contentHash: 'a'.repeat(64),
  remoteId: 'remote-001',
  outcomeRef: 'https://moltbook.example/comment/remote-001',
  readbackAt: at(3),
  verifiedBadge: false,
  ...overrides
});

function makeStore() {
  const storage = new FixtureStorage();
  return { storage, store: createSubmissionProtocolStore(storage) };
}
function prepare(store, id = identity()) {
  return store.prepare(id, { commandId: 'prepare-001', at: at(0) });
}
function apply(store, type, n, extra = {}, actionId = 'action-001') {
  return store.apply(actionId, { commandId: type + '-' + n, type, at: at(n), ...extra });
}

test('protocol exposes explicit ordered lifecycle and immutable owner identity', () => {
  assert.deepEqual(SUBMISSION_PROTOCOL_STATES, [
    'prepared', 'started', 'receipt-saved', 'readback-saved', 'published', 'quarantined'
  ]);
  const { store } = makeStore();
  assert.equal(prepare(store).status, 'prepared');
  assert.equal(prepare(store).status, 'already-prepared');
  assert.throws(() => prepare(store, identity({ contentHash: 'b'.repeat(64) })), /conflicting-submission-owner/);
  assert.equal(store.get('action-001').revision, 0);
});

test('only the first durable claim grants one POST permit; retries and races cannot grant another', async () => {
  const { store } = makeStore();
  prepare(store);
  const claims = await Promise.allSettled([
    Promise.resolve().then(() => apply(store, 'claim-send', 1, { sendPermit: 'permit-001' })),
    Promise.resolve().then(() => apply(store, 'claim-send', 1, { sendPermit: 'permit-002' }))
  ]);
  const winners = claims.filter(item => item.status === 'fulfilled');
  assert.equal(winners.length, 1);
  assert.equal(winners[0].value.postAllowed, true);
  assert.equal(claims.filter(item => item.status === 'rejected').length, 1);
  assert.throws(() => apply(store, 'claim-send', 2, { sendPermit: 'permit-002' }), /send-already-claimed/);
  assert.equal(store.get('action-001').status, 'started');
});

test('transport receipt is bounded and append-only; accepted requires a receipt', () => {
  const { store } = makeStore();
  prepare(store);
  apply(store, 'claim-send', 1, { sendPermit: 'permit-001' });
  assert.throws(() => apply(store, 'record-transport', 2, { transportOutcome: 'accepted' }), /requires-receipt/);
  const saved = apply(store, 'record-transport', 2, {
    transportOutcome: 'accepted', receipt: { statusCode: 201, remoteId: 'remote-001', requestId: 'req-001' }
  });
  assert.equal(saved.status, 'receipt-saved');
  assert.equal(saved.state.events.length, 3);
  assert.equal(saved.state.receipt.remoteId, 'remote-001');
  assert.throws(() => apply(store, 'record-transport', 3, { transportOutcome: 'timeout' }), /requires-started/);
});

test('visible readback is publication PASS even when green Verified badge is absent', () => {
  const { store } = makeStore();
  prepare(store);
  apply(store, 'claim-send', 1, { sendPermit: 'permit-001' });
  apply(store, 'record-transport', 2, {
    transportOutcome: 'accepted', receipt: { statusCode: 201, remoteId: 'remote-001' }
  });
  apply(store, 'record-readback', 3, { proof: proof() });
  const settled = apply(store, 'settle', 4);
  assert.equal(settled.status, 'published');
  assert.equal(settled.publication, 'pass');
  assert.equal(settled.challengeVerified, false);
  assert.equal(settled.postAllowed, false);
  assert.equal(store.get('action-001').status, 'published');
});

test('not-visible releases capacity only for exact authoritative readback plus not-sent/rejected transport', () => {
  for (const transportOutcome of ['not-sent', 'rejected']) {
    const { store } = makeStore();
    prepare(store);
    apply(store, 'claim-send', 1, { sendPermit: 'permit-001' });
    apply(store, 'record-transport', 2, { transportOutcome });
    apply(store, 'record-readback', 3, { proof: proof({ visible: false, remoteId: undefined, outcomeRef: undefined }) });
    const result = apply(store, 'settle', 4);
    assert.equal(result.status, 'quarantined');
    assert.equal(result.slotReleased, true);
    assert.throws(() => apply(store, 'claim-send', 5, { sendPermit: 'permit-002' }), /send-already-claimed/);
  }
});

test('timeout, unknown or accepted-but-not-visible remain quarantined and consume capacity', () => {
  for (const transportOutcome of ['timeout', 'unknown', 'accepted']) {
    const { store } = makeStore();
    prepare(store);
    apply(store, 'claim-send', 1, { sendPermit: 'permit-001' });
    apply(store, 'record-transport', 2, {
      transportOutcome,
      ...(transportOutcome === 'accepted' ? { receipt: { statusCode: 201, remoteId: 'remote-001' } } : {})
    });
    apply(store, 'record-readback', 3, { proof: proof({ visible: false, remoteId: undefined, outcomeRef: undefined }) });
    const result = apply(store, 'settle', 4);
    assert.equal(result.status, 'quarantined');
    assert.equal(result.slotReleased, false);
  }
});

test('readback must bind the exact owner identity and authoritative HTTP 200', () => {
  for (const invalid of [
    proof({ profile: 'b' }),
    proof({ contentHash: 'b'.repeat(64) }),
    proof({ readbackStatusCode: 404 }),
    proof({ readbackAt: at(99) }),
    proof({ remoteId: null })
  ]) {
    const { store } = makeStore();
    prepare(store);
    apply(store, 'claim-send', 1, { sendPermit: 'permit-001' });
    assert.throws(() => apply(store, 'record-readback', 2, { proof: invalid }), /readback|visible-readback/);
  }
});

test('crash before claim commit leaves prepared state and grants no POST permit', () => {
  const { storage, store } = makeStore();
  prepare(store);
  storage.failNext = 'before-commit';
  assert.throws(() => apply(store, 'claim-send', 1, { sendPermit: 'permit-001' }), /fixture-crash-before-commit/);
  assert.equal(store.get('action-001').status, 'prepared');
  assert.equal(apply(store, 'claim-send', 2, { sendPermit: 'permit-002' }).postAllowed, true);
});

test('crash after claim commit is recovered as started and never authorises a second POST', () => {
  const { storage, store } = makeStore();
  prepare(store);
  storage.failNext = 'after-commit';
  assert.throws(() => apply(store, 'claim-send', 1, { sendPermit: 'permit-001' }), /fixture-crash-after-commit/);
  assert.equal(store.get('action-001').status, 'started');
  assert.throws(() => apply(store, 'claim-send', 2, { sendPermit: 'permit-002' }), /send-already-claimed/);
  assert.equal(apply(store, 'record-readback', 3, { proof: proof({ visible: false, remoteId: undefined, outcomeRef: undefined }) }).status, 'readback-saved');
});

test('crashes after transport, readback and before settlement preserve durable stage for GET-only continuation', () => {
  const { storage, store } = makeStore();
  prepare(store);
  apply(store, 'claim-send', 1, { sendPermit: 'permit-001' });

  storage.failNext = 'after-commit';
  assert.throws(() => apply(store, 'record-transport', 2, {
    transportOutcome: 'accepted', receipt: { statusCode: 201, remoteId: 'remote-001' }
  }), /fixture-crash-after-commit/);
  assert.equal(store.get('action-001').status, 'receipt-saved');

  storage.failNext = 'after-commit';
  assert.throws(() => apply(store, 'record-readback', 3, { proof: proof() }), /fixture-crash-after-commit/);
  assert.equal(store.get('action-001').status, 'readback-saved');
  assert.throws(() => apply(store, 'claim-send', 4, { sendPermit: 'permit-002' }), /send-already-claimed/);

  storage.failNext = 'before-commit';
  assert.throws(() => apply(store, 'settle', 4), /fixture-crash-before-commit/);
  assert.equal(store.get('action-001').status, 'readback-saved');
  assert.equal(apply(store, 'settle', 5).status, 'published');
});

test('duplicate command IDs are idempotent only for the same transition type', () => {
  const { store } = makeStore();
  prepare(store);
  const first = store.apply('action-001', {
    commandId: 'claim-once', type: 'claim-send', at: at(1), sendPermit: 'permit-001'
  });
  const replay = store.apply('action-001', {
    commandId: 'claim-once', type: 'claim-send', at: at(1), sendPermit: 'permit-001'
  });
  assert.equal(first.postAllowed, true);
  assert.equal(replay.idempotent, true);
  assert.equal(replay.postAllowed, false);
  assert.throws(() => store.apply('action-001', {
    commandId: 'claim-once', type: 'record-transport', at: at(2), transportOutcome: 'not-sent'
  }), /command-id-conflict/);
});
