import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { RustyActivityControl } from '../../src/activity-control/index.js';

function createStorage() {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    sql: {
      exec(statement, ...bindings) {
        const trimmed = statement.trim().toUpperCase();
        if (/^(CREATE|DROP|ALTER)/u.test(trimmed)) {
          db.exec(statement);
          return Object.assign([], { rowsRead: 0, rowsWritten: 0 });
        }
        const stmt = db.prepare(statement);
        if (/^(SELECT|PRAGMA|WITH)/u.test(trimmed)) {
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

const at = '2027-01-01T10:00:00.000Z';
const state = JSON.stringify({ scanDefinitionVersion: 1, afterId: null });

test('research schedules persist independently of activity-day seeding', () => {
  const storage = createStorage();
  const first = new RustyActivityControl({ storage });
  assert.equal(first.getResearchSchedule('discussion'), null);
  assert.equal(first.setResearchSchedule('discussion', at), at);
  const restarted = new RustyActivityControl({ storage });
  assert.equal(restarted.getResearchSchedule('discussion'), at);
  assert.equal(restarted.seedResearchSchedule('discussion', at), at);
  assert.throws(() => restarted.seedResearchSchedule('discussion', '2027-01-01T10:01:00.000Z'),
    /research-ledger-schedule-conflict/u);
  assert.throws(() => restarted.setResearchSchedule('discussion', 'not-a-time'),
    /invalid-research-ledger-schedule-next-at/u);
});

test('learning records are immutable, idempotent and unique by post identity', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const record = {
    id: 'learning-1', postId: 'post-1', observedAt: at, score: 0.75,
    payload: { reason: 'useful discussion' }
  };
  assert.deepEqual(control.saveLearningRecord(record), record);
  assert.deepEqual(control.saveLearningRecord(record), record);
  assert.deepEqual(control.getLearningRecord('learning-1'), record);
  assert.deepEqual(control.listLearningRecords(10), [record]);
  assert.throws(() => control.saveLearningRecord({ ...record, score: 0.8 }),
    /research-ledger-learning-record-conflict/u);
  assert.throws(() => control.saveLearningRecord({ ...record, id: 'learning-2' }),
    /research-ledger-learning-record-conflict/u);
});

test('scan cursor claims use version and lease CAS and completion checks the generation', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const cursor = control.createResearchScanCursor({
    cursorId: 'cursor-1', scanType: 'joined-conversation', version: 0,
    status: 'scanning', claimToken: null, claimExpiresAt: null,
    stateJson: state, createdAt: at, updatedAt: at
  });
  assert.equal(cursor.version, 0);
  assert.deepEqual(control.createResearchScanCursor({
    cursorId: 'cursor-1', scanType: 'joined-conversation', version: 0,
    status: 'scanning', claimToken: null, claimExpiresAt: null,
    stateJson: state, createdAt: at, updatedAt: at
  }), cursor);

  const claimed = control.claimResearchScanCursor({
    cursorId: 'cursor-1', expectedVersion: 0, claimToken: 'claim-a',
    claimExpiresAt: '2027-01-01T10:02:00.000Z', now: at
  });
  assert.equal(claimed.version, 1);
  assert.equal(claimed.claimToken, 'claim-a');
  assert.equal(control.claimResearchScanCursor({
    cursorId: 'cursor-1', expectedVersion: 0, claimToken: 'claim-stale',
    claimExpiresAt: '2027-01-01T10:03:00.000Z', now: at
  }), null);

  assert.equal(control.checkpointResearchScanCursor({
    cursorId: 'cursor-1', expectedVersion: 1, claimToken: 'claim-a',
    now: '2027-01-01T10:01:00.000Z', status: 'deferred',
    stateJson: JSON.stringify({ ...JSON.parse(state), retryAt: '2027-01-01T10:05:00.000Z' })
  }).version, 2);

  const reclaimed = control.claimResearchScanCursor({
    cursorId: 'cursor-1', expectedVersion: 2, claimToken: 'claim-b',
    claimExpiresAt: '2027-01-01T10:04:00.000Z',
    now: '2027-01-01T10:02:00.000Z'
  });
  assert.equal(reclaimed.version, 3);
  assert.equal(control.completeResearchScanCursor({
    cursorId: 'cursor-1', expectedVersion: 3, claimToken: 'claim-b',
    now: '2027-01-01T10:02:30.000Z', stateJson: state,
    generationKind: 'joined-conversation', expectedGeneration: 4
  }), null);

  const completed = control.completeResearchScanCursor({
    cursorId: 'cursor-1', expectedVersion: 3, claimToken: 'claim-b',
    now: '2027-01-01T10:02:30.000Z', stateJson: state,
    generationKind: 'joined-conversation', expectedGeneration: 0
  });
  assert.equal(completed.status, 'complete');
  assert.equal(completed.version, 4);
  assert.equal(completed.claimToken, null);
});

test('history generations are seeded idempotently and advance monotonically with CAS', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  assert.equal(control.getResearchHistoryGeneration('discussion-candidate'), 0);
  assert.equal(control.seedResearchHistoryGeneration('discussion-candidate', 0), 0);
  assert.throws(() => control.seedResearchHistoryGeneration('discussion-candidate', 7),
    /research-ledger-generation-conflict/u);
  assert.equal(control.advanceResearchHistoryGeneration('discussion-candidate', 7), null);
  assert.equal(control.advanceResearchHistoryGeneration('discussion-candidate', 0), 1);
  assert.equal(control.getResearchHistoryGeneration('discussion-candidate'), 1);
});


test('scan cursor update rolls back after injected storage failure and can be retried after restart', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  control.createResearchScanCursor({
    cursorId: 'crash-cursor', scanType: 'joined-conversation', version: 0,
    status: 'scanning', claimToken: null, claimExpiresAt: null,
    stateJson: state, createdAt: at, updatedAt: at
  });

  const originalExec = storage.sql.exec;
  let injected = false;
  storage.sql.exec = (statement, ...bindings) => {
    if (!injected && /^UPDATE rusty_activity_research_scan_cursors/u.test(statement.trim())) {
      injected = true;
      throw new Error('injected-scan-claim-crash');
    }
    return originalExec(statement, ...bindings);
  };
  assert.throws(() => control.claimResearchScanCursor({
    cursorId: 'crash-cursor', expectedVersion: 0, claimToken: 'claim-crash',
    claimExpiresAt: '2027-01-01T10:02:00.000Z', now: at
  }), /injected-scan-claim-crash/u);
  storage.sql.exec = originalExec;

  const restarted = new RustyActivityControl({ storage });
  assert.deepEqual(restarted.getResearchScanCursor('crash-cursor'), {
    cursorId: 'crash-cursor', scanType: 'joined-conversation', version: 0,
    status: 'scanning', claimToken: null, claimExpiresAt: null,
    stateJson: state, createdAt: at, updatedAt: at
  });
  const retry = restarted.claimResearchScanCursor({
    cursorId: 'crash-cursor', expectedVersion: 0, claimToken: 'claim-retry',
    claimExpiresAt: '2027-01-01T10:02:00.000Z', now: at
  });
  assert.equal(retry.version, 1);
  assert.equal(retry.claimToken, 'claim-retry');
});

test('learning record insert rolls back after injected storage failure and replays once', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const record = {
    id: 'learning-crash', postId: 'post-crash', observedAt: at,
    score: 0.5, payload: { fixture: true }
  };
  const originalExec = storage.sql.exec;
  let injected = false;
  storage.sql.exec = (statement, ...bindings) => {
    if (!injected && /^INSERT INTO rusty_activity_learning_records/u.test(statement.trim())) {
      injected = true;
      throw new Error('injected-learning-insert-crash');
    }
    return originalExec(statement, ...bindings);
  };
  assert.throws(() => control.saveLearningRecord(record), /injected-learning-insert-crash/u);
  storage.sql.exec = originalExec;

  const restarted = new RustyActivityControl({ storage });
  assert.equal(restarted.getLearningRecord(record.id), null);
  assert.deepEqual(restarted.saveLearningRecord(record), record);
  assert.deepEqual(restarted.saveLearningRecord(record), record);
  assert.equal(restarted.listLearningRecords(10).length, 1);
});


test('independent research records preserve D1 fields and generation triggers', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const record = {
    id: 'research-1', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'post-1', createdAt: at, updatedAt: at,
    payload: { visible: true }
  };
  assert.deepEqual(control.saveIndependentResearchRecord(record), record);
  assert.equal(control.getIndependentResearchHistoryGeneration('joined-conversation'), 1);
  assert.deepEqual(control.getIndependentResearchRecord('research-1'), record);
  assert.deepEqual(control.listIndependentResearchRecords({ kind: 'joined-conversation' }), [record]);

  const updated = control.saveIndependentResearchRecord({
    ...record, payload: { visible: true, title: 'updated' }
  }, { updatedAt: '2027-01-01T10:01:00.000Z' });
  assert.equal(updated.updatedAt, '2027-01-01T10:01:00.000Z');
  assert.equal(control.getIndependentResearchHistoryGeneration('joined-conversation'), 2);

  control.saveIndependentResearchRecord({
    ...updated, kind: 'discussion-candidate', updatedAt: '2027-01-01T10:02:00.000Z'
  }, { updatedAt: '2027-01-01T10:02:00.000Z' });
  assert.equal(control.getIndependentResearchHistoryGeneration('joined-conversation'), 3);
  assert.equal(control.getIndependentResearchHistoryGeneration('discussion-candidate'), 1);
  assert.equal(control.deleteIndependentResearchRecord('research-1'), true);
  assert.equal(control.getIndependentResearchHistoryGeneration('discussion-candidate'), 2);
  assert.equal(control.deleteIndependentResearchRecord('research-1'), false);

  const legacyPayload = {
    id: 'research-legacy', kind: 'ordinary', createdAt: at,
    detail: { retained: true }
  };
  assert.deepEqual(control.saveIndependentResearchRecord(legacyPayload), {
    ...legacyPayload, updatedAt: at
  });
  assert.deepEqual(control.getIndependentResearchRecord('research-legacy'), {
    ...legacyPayload, updatedAt: at
  });
});

test('research snapshot import suppresses triggers, restores exact generations and verifies replay', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const fingerprint = 'a'.repeat(64);
  const records = [
    {
      id: 'import-joined', kind: 'joined-conversation', lane: 'moltbook',
      subject_id: 'post-joined', created_at: at, updated_at: at,
      payload_json: JSON.stringify({ id: 'import-joined', kind: 'joined-conversation', createdAt: at, updatedAt: at, source: 'snapshot' })
    },
    {
      id: 'import-candidate', kind: 'discussion-candidate', lane: 'moltbook',
      subject_id: 'post-candidate', created_at: at, updated_at: at,
      payload_json: JSON.stringify({ id: 'import-candidate', kind: 'discussion-candidate', createdAt: at, updatedAt: at, source: 'snapshot' })
    }
  ];
  const generations = {
    'joined-discussion': 0,
    'joined-conversation': 12,
    'muted-discussion': 0,
    'discussion-candidate': 7
  };
  assert.deepEqual(control.importIndependentResearchSnapshot({ records, generations, fingerprint }), {
    status: 'imported', fingerprint, recordCount: 2, generations
  });
  assert.deepEqual(control.snapshotIndependentResearchGenerations(), generations);
  assert.deepEqual(control.getIndependentResearchRecord('import-joined'), JSON.parse(records[0].payload_json));
  assert.equal(control.importIndependentResearchSnapshot({ records, generations, fingerprint }).status, 'already-imported');

  control.researchRecords.sql.exec(
    'UPDATE rusty_activity_research_records SET payload_json=? WHERE id=?',
    JSON.stringify({ ...records[0], payload: { tampered: true } }), 'import-joined'
  );
  assert.throws(
    () => control.importIndependentResearchSnapshot({ records, generations, fingerprint }),
    /research-record-import-replay-tamper/u
  );
});

test('research snapshot import rejects duplicate record identities before opening a transaction', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const record = {
    id: 'duplicate-import', kind: 'joined-conversation', lane: 'moltbook',
    subject_id: 'post-duplicate', created_at: at, updated_at: at,
    payload_json: JSON.stringify({ id: 'duplicate-import', kind: 'joined-conversation', createdAt: at, updatedAt: at, source: 'fixture' })
  };
  const generations = {
    'joined-discussion': 0, 'joined-conversation': 0,
    'muted-discussion': 0, 'discussion-candidate': 0
  };
  assert.throws(() => control.importIndependentResearchSnapshot({
    records: [record, { ...record, payload_json: JSON.stringify({ id: 'duplicate-import', kind: 'joined-conversation', createdAt: at, updatedAt: at, source: 'conflict' }) }],
    generations, fingerprint: 'c'.repeat(64)
  }), /duplicate-research-record-import-id/u);
  assert.equal(control.getIndependentResearchRecord(record.id), null);
  assert.equal(storage.sql.exec(
    'SELECT active FROM rusty_activity_research_import_mode WHERE singleton=1'
  )[0].active, 0);
});

test('research snapshot import rolls back all records and generations after an injected crash', () => {
  const storage = createStorage();
  const control = new RustyActivityControl({ storage });
  const fingerprint = 'b'.repeat(64);
  const records = [{
    id: 'import-crash', kind: 'joined-conversation', lane: 'moltbook',
    subject_id: 'post-crash', created_at: at, updated_at: at,
    payload_json: JSON.stringify({ id: 'import-crash', kind: 'joined-conversation', createdAt: at, updatedAt: at, source: 'fixture' })
  }];
  const generations = {
    'joined-discussion': 0, 'joined-conversation': 9,
    'muted-discussion': 0, 'discussion-candidate': 0
  };
  const originalExec = storage.sql.exec;
  let injected = false;
  storage.sql.exec = (statement, ...bindings) => {
    if (!injected && /^INSERT OR IGNORE INTO rusty_activity_research_records/u.test(statement.trim())) {
      injected = true;
      throw new Error('injected-research-import-crash');
    }
    return originalExec(statement, ...bindings);
  };
  assert.throws(
    () => control.importIndependentResearchSnapshot({ records, generations, fingerprint }),
    /injected-research-import-crash/u
  );
  storage.sql.exec = originalExec;

  const restarted = new RustyActivityControl({ storage });
  assert.equal(restarted.getIndependentResearchRecord('import-crash'), null);
  assert.equal(restarted.getIndependentResearchHistoryGeneration('joined-conversation'), 0);
  assert.equal(storage.sql.exec(
    'SELECT active FROM rusty_activity_research_import_mode WHERE singleton=1'
  )[0].active, 0);
  assert.deepEqual(restarted.importIndependentResearchSnapshot({ records, generations, fingerprint }), {
    status: 'imported', fingerprint, recordCount: 1, generations
  });
});


test('research snapshot import refuses pre-existing target rows and detects replay extras', () => {
  const fingerprint = 'c'.repeat(64);
  const records = [{
    id: 'exact-import', kind: 'joined-discussion', lane: 'moltbook',
    subject_id: 'thread-1', created_at: at, updated_at: at,
    payload_json: JSON.stringify({ id: 'exact-import', kind: 'joined-discussion', createdAt: at, updatedAt: at, source: true })
  }];
  const generations = {
    'joined-discussion': 3, 'joined-conversation': 0,
    'muted-discussion': 0, 'discussion-candidate': 0
  };

  const occupiedStorage = createStorage();
  const occupied = new RustyActivityControl({ storage: occupiedStorage });
  occupied.saveIndependentResearchRecord({
    id: 'pre-existing', kind: 'ordinary', lane: 'owner_other',
    createdAt: at, updatedAt: at, payload: {}
  });
  assert.throws(
    () => occupied.importIndependentResearchSnapshot({ records, generations, fingerprint }),
    /research-record-import-target-not-empty/u
  );

  const cleanStorage = createStorage();
  const clean = new RustyActivityControl({ storage: cleanStorage });
  clean.importIndependentResearchSnapshot({ records, generations, fingerprint });
  clean.researchRecords.sql.exec(
    'INSERT INTO rusty_activity_research_records(id,kind,lane,subject_id,created_at,updated_at,payload_json) VALUES(?,?,?,?,?,?,?)',
    'unexpected-extra', 'ordinary', 'owner_other', null, at, at,
    JSON.stringify({ id: 'unexpected-extra', kind: 'ordinary', lane: 'owner_other', subjectId: null, createdAt: at, updatedAt: at })
  );
  assert.throws(
    () => clean.importIndependentResearchSnapshot({ records, generations, fingerprint }),
    /research-record-import-replay-row-count-mismatch/u
  );
});
