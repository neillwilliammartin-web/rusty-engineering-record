import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ResearchLedgerStore } from '../../src/activity-control/research-ledger-store.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  const storage = {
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
  return { storage, store: new ResearchLedgerStore(storage) };
}

const t0 = '2027-01-01T10:00:00.000Z';
const t1 = '2027-01-01T10:01:00.000Z';
const t2 = '2027-01-01T10:02:00.000Z';

test('research schedules and learning records preserve their D1 fields and reject conflicting replay', () => {
  const { store } = fixture();
  assert.equal(store.getSchedule('profile-b'), null);
  assert.equal(store.setSchedule('profile-b', t1), t1);
  assert.equal(store.getSchedule('profile-b'), t1);
  assert.equal(store.setSchedule('profile-b', t2), t2);

  const learning = {
    id: 'learning-1', postId: 'post-1', observedAt: t1, score: 0.75,
    payload: { reason: 'fixture-only' }
  };
  assert.deepEqual(store.saveLearningRecord(learning), learning);
  assert.deepEqual(store.saveLearningRecord(learning), learning);
  assert.deepEqual(store.getLearningRecord('learning-1'), learning);
  assert.deepEqual(store.listLearningRecords(), [learning]);
  assert.throws(() => store.saveLearningRecord({ ...learning, score: 0.9 }),
    /research-ledger-learning-record-conflict/u);
  assert.throws(() => store.saveLearningRecord({ ...learning, id: 'learning-2' }),
    /research-ledger-learning-record-conflict/u);
});

test('scan cursor claim is versioned, exclusive, expires safely and rejects stale owners', () => {
  const { store } = fixture();
  const initial = store.createScanCursor({
    cursorId: 'joined-conversation', scanType: 'joined-conversation',
    version: 0, status: 'scanning', stateJson: '{}',
    createdAt: t0, updatedAt: t0
  });
  assert.equal(initial.version, 0);
  assert.deepEqual(store.createScanCursor({
    cursorId: 'joined-conversation', scanType: 'joined-conversation',
    version: 0, status: 'scanning', stateJson: '{}',
    createdAt: t0, updatedAt: t0
  }), initial);
  assert.throws(() => store.createScanCursor({
    cursorId: 'joined-conversation', scanType: 'other',
    version: 0, status: 'scanning', stateJson: '{}',
    createdAt: t0, updatedAt: t0
  }), /research-ledger-scan-cursor-conflict/u);

  const claimed = store.claimScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 0,
    claimToken: 'claim-a', claimExpiresAt: t2, now: t0
  });
  assert.equal(claimed.version, 1);
  assert.equal(store.claimScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 0,
    claimToken: 'claim-b', claimExpiresAt: t2, now: t1
  }), null);
  assert.equal(store.checkpointScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 1,
    claimToken: 'wrong-owner', now: t1, status: 'scanning', stateJson: '{"page":1}'
  }), null);
  const checkpoint = store.checkpointScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 1,
    claimToken: 'claim-a', now: t1, status: 'scanning', stateJson: '{"page":1}'
  });
  assert.equal(checkpoint.version, 2);
  assert.equal(checkpoint.claimToken, null);
  assert.equal(checkpoint.stateJson, '{"page":1}');

  const secondClaim = store.claimScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 2,
    claimToken: 'claim-c', claimExpiresAt: t2, now: t1
  });
  assert.equal(secondClaim.version, 3);
  assert.equal(store.checkpointScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 3,
    claimToken: 'claim-c', now: t2, status: 'deferred', stateJson: '{"retryAt":"later"}'
  }), null);
  const reclaimed = store.claimScanCursor({
    cursorId: 'joined-conversation', expectedVersion: 3,
    claimToken: 'claim-d', claimExpiresAt: '2027-01-01T10:04:00.000Z',
    now: t2
  });
  assert.equal(reclaimed.version, 4);
});

test('history generations gate scan completion and advance with compare-and-swap', () => {
  const { store } = fixture();
  assert.equal(store.getHistoryGeneration('joined-conversation'), null);
  assert.equal(store.seedHistoryGeneration('joined-conversation', 4), 4);
  assert.equal(store.seedHistoryGeneration('joined-conversation', 4), 4);
  assert.throws(() => store.seedHistoryGeneration('joined-conversation', 3),
    /research-ledger-generation-conflict/u);

  store.createScanCursor({
    cursorId: 'scan-1', scanType: 'joined-conversation',
    version: 0, status: 'scanning', stateJson: '{}',
    createdAt: t0, updatedAt: t0
  });
  const claim = store.claimScanCursor({
    cursorId: 'scan-1', expectedVersion: 0, claimToken: 'claim-1',
    claimExpiresAt: t2, now: t0
  });
  assert.equal(store.completeScanCursor({
    cursorId: 'scan-1', expectedVersion: claim.version, claimToken: 'claim-1',
    now: t1, stateJson: '{"generationSnapshot":4}',
    generationKind: 'joined-conversation', expectedGeneration: 3
  }), null);
  assert.equal(store.advanceHistoryGeneration('joined-conversation', 3), null);
  assert.equal(store.advanceHistoryGeneration('joined-conversation', 4), 5);
  assert.equal(store.completeScanCursor({
    cursorId: 'scan-1', expectedVersion: claim.version, claimToken: 'claim-1',
    now: t1, stateJson: '{"generationSnapshot":4}',
    generationKind: 'joined-conversation', expectedGeneration: 4
  }), null);
  assert.equal(store.getScanCursor('scan-1').status, 'scanning');

  store.createScanCursor({
    cursorId: 'scan-2', scanType: 'joined-conversation',
    version: 0, status: 'scanning', stateJson: '{}',
    createdAt: t0, updatedAt: t0
  });
  const current = store.claimScanCursor({
    cursorId: 'scan-2', expectedVersion: 0, claimToken: 'claim-2',
    claimExpiresAt: '2027-01-01T10:04:00.000Z', now: t1
  });
  const completed = store.completeScanCursor({
    cursorId: 'scan-2', expectedVersion: current.version, claimToken: 'claim-2',
    now: t2, stateJson: '{"generationSnapshot":5}',
    generationKind: 'joined-conversation', expectedGeneration: 5
  });
  assert.equal(completed.status, 'complete');
  assert.equal(completed.version, 2);
  assert.equal(completed.claimToken, null);
});

test('invalid timestamps, malformed cursor state and invalid generations fail closed', () => {
  const { store } = fixture();
  assert.throws(() => store.setSchedule('bad', 'not-a-time'),
    /invalid-research-ledger-schedule-next-at/u);
  assert.throws(() => store.createScanCursor({
    cursorId: 'bad', scanType: 'scan', version: 0, status: 'scanning',
    stateJson: '[]', createdAt: t0, updatedAt: t0
  }), /invalid-research-ledger-state-shape/u);
  assert.throws(() => store.seedHistoryGeneration('bad', -1),
    /invalid-research-ledger-generation/u);
});
