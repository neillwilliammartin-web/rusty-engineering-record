import { reconcileD1ReservationHistory } from './d1-reservation-history.js';

function fail(code) {
  throw new Error('offline-d1-reservation-history-projection-' + code);
}

function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}

function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}

function requireFixtureStorage(storage) {
  if (storage?.fixtureOnly !== true || !storage.sql ||
      typeof storage.sql.exec !== 'function' ||
      typeof storage.transactionSync !== 'function') {
    throw new TypeError('fixture-only SQLite storage is required');
  }
}

function createTables(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_reservation_history_imports (day_utc TEXT PRIMARY KEY, fingerprint TEXT NOT NULL UNIQUE, source_json TEXT NOT NULL, imported_at TEXT NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_reservation_usage_history (identity TEXT PRIMARY KEY, owner_job_id TEXT NOT NULL, state TEXT NOT NULL, bucket TEXT NOT NULL, day_utc TEXT NOT NULL, source_row_json TEXT NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_reservation_community_history (identity TEXT PRIMARY KEY, owner_job_id TEXT, state TEXT NOT NULL, bucket TEXT NOT NULL, day_utc TEXT NOT NULL, source_row_json TEXT NOT NULL)");
}

function expectedEnvelope(view) {
  return JSON.stringify({
    sourceFingerprint: view.sourceFingerprint,
    dayUtc: view.dayUtc,
    sourceCounts: view.sourceCounts,
    stateCounts: view.stateCounts,
    recordCount: view.recordCount,
    records: view.records
  });
}

function readback(sql, view) {
  const usage = rows(sql, 'SELECT identity,owner_job_id,state,bucket,day_utc,source_row_json FROM rusty_activity_reservation_usage_history ORDER BY identity');
  const community = rows(sql, 'SELECT identity,owner_job_id,state,bucket,day_utc,source_row_json FROM rusty_activity_reservation_community_history ORDER BY identity');
  const expectedUsage = view.records.filter(record => record.kind === 'usage-reservation-history');
  const expectedCommunity = view.records.filter(record => record.kind === 'community-action-reservation-history');
  const compare = (actual, expected, kind) => {
    if (actual.length !== expected.length) fail('readback-count-mismatch:' + kind);
    const byId = new Map(actual.map(row => [row.identity, row]));
    if (byId.size !== actual.length) fail('readback-duplicate-identity:' + kind);
    for (const record of expected) {
      const saved = byId.get(record.identity);
      if (!saved || saved.owner_job_id !== record.ownerJobId ||
          saved.state !== record.state || saved.bucket !== record.bucket ||
          saved.day_utc !== record.dayUtc || saved.source_row_json !== record.sourceRowJson) {
        fail('readback-row-mismatch:' + kind);
      }
    }
  };
  compare(usage, expectedUsage, 'usage');
  compare(community, expectedCommunity, 'community');
  return { usage, community };
}

/**
 * Fixture-only atomic copy of verified D1 reservation rows into inert history
 * tables. These tables deliberately expose no active-reservation/claim API.
 * Operational AI and community reservation stores remain separate.
 */
export async function projectD1ReservationHistoryFixture(storage, snapshot, { crashAt = null } = {}) {
  requireFixtureStorage(storage);
  if (crashAt !== null && typeof crashAt !== 'string') {
    throw new TypeError('crashAt must be a named fixture checkpoint');
  }
  const view = await reconcileD1ReservationHistory(snapshot);
  if (view.createsAuthority !== false || view.grantsAiAllowance !== false ||
      view.createsClaimableActions !== false) fail('authority-invariant-invalid');

  const sql = storage.sql;
  createTables(sql);
  const sourceJson = expectedEnvelope(view);

  return storage.transactionSync(() => {
    const existing = one(sql,
      'SELECT fingerprint,source_json FROM rusty_activity_reservation_history_imports WHERE day_utc=?',
      view.dayUtc);
    if (existing) {
      if (existing.fingerprint !== view.sourceFingerprint || existing.source_json !== sourceJson) {
        fail('day-fingerprint-conflict');
      }
      readback(sql, view);
      return Object.freeze({
        status: 'already-imported',
        dayUtc: view.dayUtc,
        fingerprint: view.sourceFingerprint,
        recordCount: view.recordCount
      });
    }
    if (Number(one(sql, 'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history_imports')?.count ?? 0) !== 0) {
      fail('different-day-import-already-present');
    }
    for (const table of [
      'rusty_activity_reservation_usage_history',
      'rusty_activity_reservation_community_history'
    ]) {
      if (Number(one(sql, 'SELECT COUNT(*) AS count FROM ' + table)?.count ?? 0) !== 0) {
        fail('target-not-empty:' + table);
      }
    }

    sql.exec(
      'INSERT INTO rusty_activity_reservation_history_imports(day_utc,fingerprint,source_json,imported_at) VALUES(?,?,?,?)',
      view.dayUtc, view.sourceFingerprint, sourceJson, snapshot.snapshotAt
    );
    if (crashAt === 'after-manifest') throw new Error('fixture-crash:after-manifest');

    for (const record of view.records.filter(item => item.kind === 'usage-reservation-history')) {
      sql.exec(
        'INSERT INTO rusty_activity_reservation_usage_history(identity,owner_job_id,state,bucket,day_utc,source_row_json) VALUES(?,?,?,?,?,?)',
        record.identity, record.ownerJobId, record.state, record.bucket, record.dayUtc, record.sourceRowJson
      );
    }
    if (crashAt === 'after-usage') throw new Error('fixture-crash:after-usage');

    for (const record of view.records.filter(item => item.kind === 'community-action-reservation-history')) {
      sql.exec(
        'INSERT INTO rusty_activity_reservation_community_history(identity,owner_job_id,state,bucket,day_utc,source_row_json) VALUES(?,?,?,?,?,?)',
        record.identity, record.ownerJobId, record.state, record.bucket, record.dayUtc, record.sourceRowJson
      );
    }
    if (crashAt === 'after-community') throw new Error('fixture-crash:after-community');

    readback(sql, view);
    if (crashAt === 'before-commit') throw new Error('fixture-crash:before-commit');
    return Object.freeze({
      status: 'imported',
      dayUtc: view.dayUtc,
      fingerprint: view.sourceFingerprint,
      recordCount: view.recordCount
    });
  });
}
