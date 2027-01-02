import { verifyD1ActivitySnapshot } from './d1-activity-snapshot.js';

function fail(code) {
  throw new Error('offline-d1-reservation-history-' + code);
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

function sectionRows(snapshot, section) {
  return snapshot[section].pages.flatMap(page => page.rows);
}

function communityOwnerIndex(snapshot) {
  const index = new Map();
  for (const row of sectionRows(snapshot, 'runtimeRecords')) {
    if (row.record_type !== 'job') continue;
    let envelope;
    try { envelope = JSON.parse(row.payload_json); } catch { fail('job-payload-invalid'); }
    const payload = envelope.payload ?? envelope;
    const key = payload?.communityReservationKey;
    if (typeof key !== 'string') continue;
    const owners = index.get(key) ?? [];
    owners.push({ jobId: row.record_id, kind: envelope?.kind ?? payload?.kind });
    index.set(key, owners);
  }
  for (const owners of index.values()) {
    owners.sort((a, b) => a.jobId.localeCompare(b.jobId));
  }
  return index;
}

function expectedRows(snapshot) {
  const owners = communityOwnerIndex(snapshot);
  const usage = sectionRows(snapshot, 'usageReservations')
    .map(row => ({
      family: 'usage',
      sourceIdentity: 'usage:' + row.id,
      dayUtc: row.day_utc,
      ownerRefsJson: JSON.stringify([row.job_id]),
      sourceRowJson: JSON.stringify(row)
    }))
    .sort((a, b) => a.sourceIdentity.localeCompare(b.sourceIdentity));
  const community = sectionRows(snapshot, 'communityActionReservations')
    .map(row => {
      const matchingOwners = owners.get(row.idempotency_key) ?? [];
      if (matchingOwners.length > 1) fail('community-owner-ambiguous');
      if (row.status !== 'released' && matchingOwners.length !== 1) {
        fail('community-owner-missing');
      }
      if (matchingOwners.length === 1 && matchingOwners[0].kind !== row.action_type) {
        fail('community-owner-kind-mismatch');
      }
      return {
        family: 'community',
        sourceIdentity: 'community:' + row.idempotency_key,
        dayUtc: row.day_utc,
        ownerRefsJson: JSON.stringify(matchingOwners.map(owner => owner.jobId)),
        sourceRowJson: JSON.stringify(row)
      };
    })
    .sort((a, b) => a.sourceIdentity.localeCompare(b.sourceIdentity));

  // Cross-ledger accounting: every verified source row must produce exactly
  // one family-qualified history identity and every owner link must be valid.
  for (const [family, items, section] of [
    ['usage', usage, 'usageReservations'],
    ['community', community, 'communityActionReservations']
  ]) {
    const identities = new Set();
    for (const item of items) {
      if (item.family !== family || identities.has(item.sourceIdentity)) {
        fail('source-identity-duplicate:' + family);
      }
      identities.add(item.sourceIdentity);
      let ownerRefs;
      try { ownerRefs = JSON.parse(item.ownerRefsJson); } catch { fail('owner-reference-invalid:' + family); }
      if (!Array.isArray(ownerRefs) ||
          ownerRefs.some(ownerId => typeof ownerId !== 'string' || ownerId.length === 0) ||
          new Set(ownerRefs).size !== ownerRefs.length) {
        fail('owner-reference-invalid:' + family);
      }
      if (family === 'usage' && ownerRefs.length !== 1) {
        fail('usage-owner-cardinality-invalid');
      }
      if (family === 'community' && ownerRefs.length > 1) {
        fail('community-owner-cardinality-invalid');
      }
    }
    if (items.length !== sectionRows(snapshot, section).length) {
      fail('source-accounting-count-mismatch:' + family);
    }
  }
  return { usage, community };
}

function createTables(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_reservation_history (family TEXT NOT NULL CHECK(family IN (\'usage\',\'community\')), source_identity TEXT NOT NULL, day_utc TEXT NOT NULL, owner_refs_json TEXT NOT NULL, source_row_json TEXT NOT NULL, PRIMARY KEY(family,source_identity))');
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_reservation_history_imports (day_utc TEXT PRIMARY KEY, fingerprint TEXT NOT NULL UNIQUE, source_counts_json TEXT NOT NULL, imported_at TEXT NOT NULL)');
}

function readback(sql, expected) {
  for (const family of ['usage', 'community']) {
    const actual = rows(sql,
      'SELECT family,source_identity,day_utc,owner_refs_json,source_row_json FROM rusty_activity_reservation_history WHERE family=? ORDER BY source_identity',
      family);
    const wanted = expected[family];
    if (actual.length !== wanted.length) fail('readback-count-mismatch:' + family);
    const byIdentity = new Map(actual.map(row => [row.source_identity, row]));
    if (byIdentity.size !== wanted.length) fail('readback-duplicate-identity:' + family);
    for (const item of wanted) {
      const saved = byIdentity.get(item.sourceIdentity);
      if (!saved || saved.family !== item.family || saved.day_utc !== item.dayUtc ||
          saved.owner_refs_json !== item.ownerRefsJson ||
          saved.source_row_json !== item.sourceRowJson) {
        fail('readback-row-mismatch:' + family);
      }
    }
  }
  const total = rows(sql, 'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history')[0]?.count ?? 0;
  const expectedTotal = expected.usage.length + expected.community.length;
  if (Number(total) !== expectedTotal) fail('readback-total-mismatch');
  return Number(total);
}

/**
 * Fixture-only, non-claimable preservation of both D1 reservation families.
 * This store is intentionally separate from operational AI/community ledgers.
 */
export async function importD1ReservationHistoryFixture(storage, snapshot, { crashAt = null } = {}) {
  requireFixtureStorage(storage);
  const checkpoints = new Set([
    'after-manifest', 'after-usage', 'after-community', 'before-commit', 'after-commit'
  ]);
  if (crashAt !== null && !checkpoints.has(crashAt)) {
    throw new TypeError('invalid fixture crash checkpoint');
  }
  const verification = await verifyD1ActivitySnapshot(snapshot);
  if (verification.fingerprint !== snapshot.fingerprint) fail('fingerprint-mismatch');
  const expected = expectedRows(snapshot);
  const counts = {
    usageReservations: expected.usage.length,
    communityActionReservations: expected.community.length
  };
  const countsJson = JSON.stringify(counts);
  const sql = storage.sql;
  createTables(sql);

  const result = storage.transactionSync(() => {
    const existing = one(sql,
      'SELECT fingerprint,source_counts_json FROM rusty_activity_reservation_history_imports WHERE day_utc=?',
      snapshot.dayUtc);
    if (existing) {
      if (existing.fingerprint !== snapshot.fingerprint ||
          existing.source_counts_json !== countsJson) fail('day-fingerprint-conflict');
      const total = readback(sql, expected);
      return Object.freeze({
        status: 'already-imported',
        dayUtc: snapshot.dayUtc,
        fingerprint: snapshot.fingerprint,
        recordCount: total,
        sourceCounts: Object.freeze({ ...counts }),
        createsAuthority: false,
        grantsAiAllowance: false,
        createsClaimableActions: false
      });
    }
    if (Number(one(sql,
      'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history_imports')?.count ?? 0) !== 0) {
      fail('different-day-import-already-present');
    }
    if (Number(one(sql,
      'SELECT COUNT(*) AS count FROM rusty_activity_reservation_history')?.count ?? 0) !== 0) {
      fail('history-target-not-empty');
    }

    sql.exec(
      'INSERT INTO rusty_activity_reservation_history_imports(day_utc,fingerprint,source_counts_json,imported_at) VALUES(?,?,?,?)',
      snapshot.dayUtc, snapshot.fingerprint, countsJson, snapshot.snapshotAt
    );
    if (crashAt === 'after-manifest') throw new Error('fixture-crash:after-manifest');

    for (const item of expected.usage) {
      sql.exec(
        'INSERT INTO rusty_activity_reservation_history(family,source_identity,day_utc,owner_refs_json,source_row_json) VALUES(?,?,?,?,?)',
        item.family, item.sourceIdentity, item.dayUtc, item.ownerRefsJson, item.sourceRowJson
      );
    }
    if (crashAt === 'after-usage') throw new Error('fixture-crash:after-usage');

    for (const item of expected.community) {
      sql.exec(
        'INSERT INTO rusty_activity_reservation_history(family,source_identity,day_utc,owner_refs_json,source_row_json) VALUES(?,?,?,?,?)',
        item.family, item.sourceIdentity, item.dayUtc, item.ownerRefsJson, item.sourceRowJson
      );
    }
    if (crashAt === 'after-community') throw new Error('fixture-crash:after-community');
    if (crashAt === 'before-commit') throw new Error('fixture-crash:before-commit');

    const total = readback(sql, expected);
    return Object.freeze({
      status: 'imported',
      dayUtc: snapshot.dayUtc,
      fingerprint: snapshot.fingerprint,
      recordCount: total,
      sourceCounts: Object.freeze({ ...counts }),
      createsAuthority: false,
      grantsAiAllowance: false,
      createsClaimableActions: false
    });
  });

  if (crashAt === 'after-commit') throw new Error('fixture-crash:after-commit');
  return result;
}
