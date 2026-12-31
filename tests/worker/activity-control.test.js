import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker, { RustyActivityControl } from '../../src/activity-control/index.js';
import { RustyActivityControlStateMachine } from '../../src/activity-control/state-machine.js';

function createStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    sql: {
      exec(statement, ...bindings) {
        const trimmed = statement.trim().toUpperCase();
        if (/^(CREATE|DROP|ALTER)\b/u.test(trimmed)) {
          db.exec(statement);
          return Object.assign([], { rowsRead: 0, rowsWritten: 0 });
        }
        const stmt = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)\b/u.test(trimmed)) {
          const result = stmt.all(...bindings);
          return Object.assign(result, { rowsRead: result.length, rowsWritten: 0 });
        }
        const result = stmt.run(...bindings);
        return Object.assign([], { rowsRead: 0, rowsWritten: Number(result.changes) });
      }
    },
    transactionSync(callback) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = callback();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

const dayUtc = '2026-12-31';
const seededAt = '2026-12-31T14:20:00.000Z';
const fingerprint = 'a'.repeat(64);
const contentHash = 'b'.repeat(64);
const grant = { grantId: 'offline-test-grant' };

function manifest(actionId, { profile = 'a', kind = 'comment', expiresAt = '2026-12-31T23:59:00.000Z' } = {}) {
  return {
    actionId, profile, kind, targetId: `target-${actionId}`, contentHash, expiresAt,
    payloadJson: JSON.stringify({ text: `prepared ${actionId}` })
  };
}

function machine(storage = createStorage(), options = {}) {
  return {
    storage,
    control: new RustyActivityControlStateMachine(storage, {
      verifyBudgetGrant: () => true,
      tokenFactory: (() => { let n = 0; return () => `claim-${++n}`; })(),
      ...options
    })
  };
}

function seed(control, manifests) {
  return control.seedDay({ dayUtc, fingerprint, seededAt, manifests, lastPublicActionAt: null, budgetGrant: grant });
}

test('isolated Durable Object host exposes no HTTP control surface', async () => {
  const response = await worker.fetch(new Request('https://offline.invalid/control'));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'Not found');
});

test('production Durable Object budget gate rejects all grants, even with a supplied test-shaped grant', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage }, { RUSTY_ACTIVITY_CONTROL_OFFLINE_ONLY: 'false' });
  assert.throws(() => control.seedDay({
    dayUtc, fingerprint, seededAt, manifests: [manifest('blocked')], budgetGrant: grant
  }), /account-wide-durable-object-budget-unverified/u);
  assert.deepEqual(control.getDayStatus(), { seeded: false });
});

test('offline state machine seeds once and treats an identical seed as idempotent', () => {
  const { control } = machine();
  assert.deepEqual(seed(control, [manifest('one')]), { status: 'seeded', dayUtc, actionCount: 1 });
  assert.deepEqual(seed(control, [manifest('one')]), { status: 'already-seeded', dayUtc, actionCount: 1 });
  assert.equal(control.getDayStatus().seeded, true);
});

test('conflicting day or seed fingerprint cannot overwrite an existing ledger', () => {
  const { control } = machine();
  seed(control, [manifest('one')]);
  assert.throws(() => control.seedDay({
    dayUtc, fingerprint: 'c'.repeat(64), seededAt, manifests: [], lastPublicActionAt: null, budgetGrant: grant
  }), /conflicting-or-previous-day-seed/u);
});

test('shared comment/reply/thread cap is atomic across both profiles', () => {
  const { control } = machine();
  seed(control, Array.from({ length: 51 }, (_, i) =>
    manifest(`comment-${i}`, { profile: i % 2 ? 'a' : 'b', kind: ['comment','reply','thread'][i % 3] })
  ));
  for (let i = 0; i < 50; i++) {
    control.claimAction({
      actionId: `comment-${i}`, profile: i % 2 ? 'a' : 'b',
      heartbeatId: `heartbeat-${i}`, now: new Date(Date.parse('2026-12-31T14:30:00.000Z') + i * 21_000).toISOString()
    });
  }
  assert.throws(() => control.claimAction({
    actionId: 'comment-50', profile: 'b', heartbeatId: 'heartbeat-last',
    now: '2026-12-31T14:31:00.000Z'
  }), /daily-comment-reply-cap-reached/u);
  assert.equal(control.getDayStatus().commentReplyReserved, 50);
});

test('five-post cap is shared across profiles and a started post reserves its slot', () => {
  const { control } = machine();
  seed(control, Array.from({ length: 6 }, (_, i) => manifest(`post-${i}`, {
    profile: i % 2 ? 'a' : 'b', kind: 'post'
  })));
  for (let i = 0; i < 5; i++) {
    control.claimAction({
      actionId: `post-${i}`, profile: i % 2 ? 'a' : 'b',
      heartbeatId: `heartbeat-${i}`, now: new Date(Date.parse('2026-12-31T14:30:00.000Z') + i * 21_000).toISOString()
    });
  }
  assert.throws(() => control.claimAction({
    actionId: 'post-5', profile: 'a', heartbeatId: 'heartbeat-last',
    now: '2026-12-31T14:31:00.000Z'
  }), /daily-post-cap-reached/u);
});

test('three comment/reply starts per heartbeat are enforced across profiles', () => {
  const { control } = machine();
  seed(control, Array.from({ length: 4 }, (_, i) => manifest(`c-${i}`, { profile: i % 2 ? 'a' : 'b' })));
  for (let i = 0; i < 3; i++) {
    control.claimAction({
      actionId: `c-${i}`, profile: i % 2 ? 'a' : 'b', heartbeatId: 'same-heartbeat',
      now: new Date(Date.parse('2026-12-31T14:30:00.000Z') + i * 21_000).toISOString()
    });
  }
  assert.throws(() => control.claimAction({
    actionId: 'c-3', profile: 'a', heartbeatId: 'same-heartbeat',
    now: '2026-12-31T14:31:00.000Z'
  }), /heartbeat-comment-reply-cap-reached/u);
});

test('a started action cannot be claimed twice and mismatched profile cannot claim it', () => {
  const { control } = machine();
  seed(control, [manifest('owned', { profile: 'a' })]);
  assert.throws(() => control.claimAction({
    actionId: 'owned', profile: 'b', heartbeatId: 'hb', now: '2026-12-31T14:30:00.000Z'
  }), /action-ownership-mismatch/u);
  control.claimAction({
    actionId: 'owned', profile: 'a', heartbeatId: 'hb', now: '2026-12-31T14:30:00.000Z'
  });
  assert.throws(() => control.claimAction({
    actionId: 'owned', profile: 'a', heartbeatId: 'hb-2', now: '2026-12-31T14:31:00.000Z'
  }), /action-not-prepared/u);
});

test('shared public-action pacing blocks too-soon actions across both profiles', () => {
  const { control } = machine();
  seed(control, [manifest('first'), manifest('second', { profile: 'b' })]);
  control.claimAction({
    actionId: 'first', profile: 'a', heartbeatId: 'hb-1',
    now: '2026-12-31T14:30:00.000Z'
  });
  assert.throws(() => control.claimAction({
    actionId: 'second', profile: 'b', heartbeatId: 'hb-2',
    now: '2026-12-31T14:30:20.000Z'
  }), /shared-public-action-spacing-not-met/u);
});

test('only visible readback with green Verified evidence marks an action verified', () => {
  const { control } = machine();
  seed(control, [manifest('verified'), manifest('uncertain')]);
  const claim = control.claimAction({
    actionId: 'verified', profile: 'a', heartbeatId: 'hb',
    now: '2026-12-31T14:30:00.000Z'
  });
  assert.deepEqual(control.recordActionResult({
    actionId: 'verified', claimToken: claim.claimToken,
    outcomeRef: 'moltbook-post-123', visible: true, verifiedBadge: true
  }), { status: 'verified', actionId: 'verified', idempotent: false });
  const uncertain = control.claimAction({
    actionId: 'uncertain', profile: 'a', heartbeatId: 'hb-2',
    now: '2026-12-31T14:31:00.000Z'
  });
  assert.deepEqual(control.recordActionResult({
    actionId: 'uncertain', claimToken: uncertain.claimToken,
    outcomeRef: null, visible: true, verifiedBadge: false
  }), { status: 'quarantined', actionId: 'uncertain', idempotent: false });
  assert.throws(() => control.claimAction({
    actionId: 'uncertain', profile: 'a', heartbeatId: 'hb-3',
    now: '2026-12-31T14:32:00.000Z'
  }), /action-not-prepared/u);
});

test('recording the same terminal outcome is idempotent and never resends', () => {
  const { control } = machine();
  seed(control, [manifest('one')]);
  const claim = control.claimAction({
    actionId: 'one', profile: 'a', heartbeatId: 'hb',
    now: '2026-12-31T14:30:00.000Z'
  });
  const result = {
    actionId: 'one', claimToken: claim.claimToken,
    outcomeRef: 'moltbook-post-123', visible: true, verifiedBadge: true
  };
  assert.equal(control.recordActionResult(result).status, 'verified');
  assert.deepEqual(control.recordActionResult(result), {
    status: 'verified', actionId: 'one', idempotent: true
  });
});


test('the prior UTC day public-action timestamp carries into the new daily object', () => {
  const { control } = machine();
  control.seedDay({
    dayUtc: '2027-01-01',
    fingerprint: 'd'.repeat(64),
    seededAt: '2027-01-01T00:00:10.000Z',
    lastPublicActionAt: '2026-12-31T23:59:55.000Z',
    manifests: [manifest('after-midnight', { expiresAt: '2027-01-01T23:59:00.000Z' })],
    budgetGrant: grant
  });
  assert.throws(() => control.claimAction({
    actionId: 'after-midnight', profile: 'a', heartbeatId: 'hb',
    now: '2027-01-01T00:00:10.000Z'
  }), /shared-public-action-spacing-not-met/u);
});

test('invalid calendar dates are rejected without throwing a date conversion error', () => {
  const { control } = machine();
  assert.throws(() => control.seedDay({
    dayUtc: '2026-13-99', fingerprint, seededAt, manifests: [], budgetGrant: grant
  }), /invalid-day-utc/u);
});

test('a stale day or expired prepared item cannot be claimed', () => {
  const { control } = machine();
  seed(control, [manifest('expired', { expiresAt: '2026-12-31T14:00:00.000Z' })]);
  assert.throws(() => control.claimAction({
    actionId: 'expired', profile: 'a', heartbeatId: 'hb',
    now: '2026-12-31T14:30:00.000Z'
  }), /prepared-action-expired/u);
  assert.throws(() => control.claimAction({
    actionId: 'expired', profile: 'a', heartbeatId: 'hb',
    now: '2027-01-01T00:01:00.000Z'
  }), /activity-day-not-seeded/u);
});
