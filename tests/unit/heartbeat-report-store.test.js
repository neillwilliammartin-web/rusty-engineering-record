import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { HeartbeatReportStore } from '../../src/activity-control/heartbeat-report-store.js';

function storageFixture(db = new DatabaseSync(':memory:')) {
  return {
    db,
    crashAt: null,
    sql: {
      exec(statement, ...bindings) {
        const trimmed = statement.trim();
        if (/^(SELECT|PRAGMA|WITH)\\b/iu.test(trimmed)) return db.prepare(statement).all(...bindings);
        return db.prepare(statement).run(...bindings);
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

const report = (heartbeatId, startedAt, updatedAt, extra = {}) => ({
  heartbeatId, startedAt, updatedAt, status: 'completed',
  events: [{ id: heartbeatId + ':event:1', at: updatedAt, type: 'heartbeat-finished' }],
  pendingWork: [], problems: [], resourceUsage: { d1RowsRead: 12 },
  dailyActivity: { comments: 1, posts: 0 }, evidence: { source: 'fixture' },
  ...extra
});

test('saves, reads and lists complete report payloads without granting authority', () => {
  const storage = storageFixture();
  const store = new HeartbeatReportStore(storage);
  const first = report('hb-001', '2027-01-01T10:00:00.000Z', '2027-01-01T10:01:00.000Z');
  const second = report('hb-002', '2027-01-01T11:00:00.000Z', '2027-01-01T11:01:00.000Z');
  assert.deepEqual(store.save(first), { saved: true, report: first });
  store.save(second);
  assert.deepEqual(store.get('hb-001'), first);
  assert.deepEqual(store.list(), [second, first]);
  assert.equal(store.list(1).length, 1);
  assert.equal(storage.db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name LIKE '%authority%'").get().n, 0);
});

test('same heartbeat report replay is idempotent and update preserves D1 creation ordering', () => {
  const storage = storageFixture();
  const store = new HeartbeatReportStore(storage);
  const initial = report('hb-001', '2027-01-01T10:00:00.000Z', '2027-01-01T10:01:00.000Z');
  store.save(initial);
  assert.deepEqual(store.save(initial), { saved: true, report: initial });
  const changed = report('hb-001', '2027-01-01T10:05:00.000Z', '2027-01-01T10:06:00.000Z', {
    status: 'completed-with-warnings', problems: ['fixture-warning']
  });
  assert.deepEqual(store.save(changed), { saved: true, report: changed });
  assert.deepEqual(store.get('hb-001'), changed);
  assert.equal(storage.db.prepare('SELECT started_at FROM rusty_activity_heartbeat_reports WHERE heartbeat_id=?').get('hb-001').started_at,
    '2027-01-01T10:00:00.000Z');
});

test('rejects invalid report identities, timestamps and list bounds', () => {
  const store = new HeartbeatReportStore(storageFixture());
  assert.throws(() => store.save(null), /invalid-heartbeat-report/u);
  assert.throws(() => store.save(report(' ', '2027-01-01T10:00:00.000Z', '2027-01-01T10:01:00.000Z')), /invalid-heartbeat-report-heartbeat-id/u);
  assert.throws(() => store.save(report('hb-1', 'not-a-time', '2027-01-01T10:01:00.000Z')), /invalid-heartbeat-report-started-at/u);
  assert.throws(() => store.list(0), /invalid-heartbeat-report-limit/u);
  assert.throws(() => store.list(2001), /invalid-heartbeat-report-limit/u);
});

test('pre-commit crash rolls back and post-commit crash is recovered by a fresh store instance', () => {
  const storage = storageFixture();
  const store = new HeartbeatReportStore(storage);
  const before = report('hb-before', '2027-01-01T10:00:00.000Z', '2027-01-01T10:01:00.000Z');
  storage.crashAt = 'before-commit';
  assert.throws(() => store.save(before), /injected-crash-before-commit/u);
  assert.equal(store.get('hb-before'), null);

  const after = report('hb-after', '2027-01-01T11:00:00.000Z', '2027-01-01T11:01:00.000Z');
  storage.crashAt = 'after-commit';
  assert.throws(() => store.save(after), /injected-crash-after-commit/u);
  const restarted = new HeartbeatReportStore(storageFixture(storage.db));
  assert.deepEqual(restarted.get('hb-after'), after);
  assert.deepEqual(restarted.save(after), { saved: true, report: after });
});

test('detects corrupt or mismatched persisted report payloads', () => {
  const storage = storageFixture();
  const store = new HeartbeatReportStore(storage);
  const value = report('hb-corrupt', '2027-01-01T10:00:00.000Z', '2027-01-01T10:01:00.000Z');
  store.save(value);
  storage.db.prepare('UPDATE rusty_activity_heartbeat_reports SET payload_json=? WHERE heartbeat_id=?')
    .run('{bad-json', value.heartbeatId);
  assert.throws(() => store.get(value.heartbeatId), /heartbeat-report-payload-corrupt/u);
  storage.db.prepare('UPDATE rusty_activity_heartbeat_reports SET payload_json=? WHERE heartbeat_id=?')
    .run(JSON.stringify({ ...value, heartbeatId: 'other' }), value.heartbeatId);
  assert.throws(() => store.get(value.heartbeatId), /heartbeat-report-row-payload-mismatch/u);
});
