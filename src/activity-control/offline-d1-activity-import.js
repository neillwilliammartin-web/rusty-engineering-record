import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot,
  verifyD1ActivitySnapshot
} from './d1-activity-snapshot.js';

const ROW_KEYS = Object.freeze({
  runtimeRecords: row => JSON.stringify([row.record_type, row.record_id]),
  usageReservations: row => row.id,
  communityActionReservations: row => row.idempotency_key,
  researchRecords: row => row.id,
  researchSchedules: row => row.name,
  learningRecords: row => row.id,
  researchScanCursors: row => row.cursor_id,
  researchHistoryGenerations: row => row.kind
});

function fail(code) {
  throw new Error('offline-d1-activity-import-' + code);
}

function rowsFor(snapshot, section) {
  return snapshot[section].pages.flatMap(page => page.rows);
}

function rowKey(section, row) {
  const key = ROW_KEYS[section](row);
  if (typeof key !== 'string' || !key || key.length > 600) {
    fail('row-identity-invalid:' + section);
  }
  return key;
}

function ensureFixtureStorage(storage) {
  if (!storage || storage.fixtureOnly !== true || !storage.sql ||
      typeof storage.sql.exec !== 'function' ||
      typeof storage.transactionSync !== 'function') {
    throw new TypeError('fixture-only SQLite storage is required');
  }
}

function createTables(storage) {
  storage.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_d1_import_fixture_manifest (' +
    'day_utc TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, snapshot_at TEXT NOT NULL, ' +
    'section_counts_json TEXT NOT NULL, total_rows INTEGER NOT NULL, snapshot_json TEXT NOT NULL, ' +
    "status TEXT NOT NULL CHECK(status='staged'))");
  storage.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_d1_import_fixture_rows (' +
    'day_utc TEXT NOT NULL, fingerprint TEXT NOT NULL, section TEXT NOT NULL, ' +
    'record_key TEXT NOT NULL, row_json TEXT NOT NULL, ' +
    'PRIMARY KEY(day_utc,section,record_key))');
}

/**
 * Copy a verified snapshot into isolated fixture-only staging tables.
 * These rows are deliberately not projected into claimable action, AI,
 * heartbeat, notification or pacing tables. No send authority is created.
 */
export async function stageD1ActivitySnapshotFixture(storage, snapshot, {
  crashAt = null,
  maxSnapshotBytes = 64 * 1024 * 1024
} = {}) {
  ensureFixtureStorage(storage);
  if (crashAt !== null && typeof crashAt !== 'string') {
    throw new TypeError('crashAt must be a named fixture checkpoint');
  }
  if (!Number.isSafeInteger(maxSnapshotBytes) || maxSnapshotBytes < 1024 ||
      maxSnapshotBytes > 128 * 1024 * 1024) {
    throw new TypeError('fixture import byte ceiling is invalid');
  }
  const verification = await verifyD1ActivitySnapshot(snapshot);
  const fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  if (verification.fingerprint !== fingerprint ||
      snapshot.fingerprint !== fingerprint) fail('fingerprint-mismatch');
  const encodedBytes = new TextEncoder().encode(JSON.stringify(snapshot)).byteLength;
  if (encodedBytes > maxSnapshotBytes) fail('snapshot-byte-limit-exceeded');

  const sectionRows = new Map();
  let totalRows = 0;
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const rows = rowsFor(snapshot, section);
    const seen = new Set();
    for (const row of rows) {
      const key = rowKey(section, row);
      if (seen.has(key)) fail('duplicate-row-identity:' + section);
      seen.add(key);
    }
    sectionRows.set(section, rows);
    totalRows += rows.length;
  }
  const sectionCounts = Object.fromEntries(
    D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.map(section =>
      [section, sectionRows.get(section).length])
  );

  createTables(storage);
  return storage.transactionSync(() => {
    const existing = storage.sql.exec(
      'SELECT fingerprint,snapshot_at,section_counts_json,total_rows,snapshot_json,status ' +
      'FROM rusty_activity_d1_import_fixture_manifest WHERE day_utc=?',
      snapshot.dayUtc
    )[0] ?? null;
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        fail('day-already-staged-with-different-fingerprint');
      }
      if (existing.snapshot_at !== snapshot.snapshotAt ||
          existing.section_counts_json !== JSON.stringify(sectionCounts) ||
          existing.total_rows !== totalRows || existing.snapshot_json !== JSON.stringify(snapshot) ||
          existing.status !== 'staged') {
        fail('existing-manifest-content-mismatch');
      }
      for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
        for (const row of sectionRows.get(section)) {
          const key = rowKey(section, row);
          const saved = storage.sql.exec(
            'SELECT fingerprint,row_json FROM rusty_activity_d1_import_fixture_rows ' +
            'WHERE day_utc=? AND section=? AND record_key=?',
            snapshot.dayUtc, section, key
          )[0] ?? null;
          if (!saved || saved.fingerprint !== fingerprint ||
              saved.row_json !== JSON.stringify(row)) {
            fail('existing-row-content-mismatch:' + section);
          }
        }
      }
      const storedCount = storage.sql.exec(
        'SELECT COUNT(*) AS count FROM rusty_activity_d1_import_fixture_rows WHERE day_utc=?',
        snapshot.dayUtc
      )[0]?.count;
      if (storedCount !== totalRows) fail('existing-row-count-mismatch');
      return Object.freeze({
        status: 'already-staged',
        dayUtc: snapshot.dayUtc,
        fingerprint,
        totalRows,
        sectionCounts: Object.freeze(sectionCounts)
      });
    }

    storage.sql.exec(
      "INSERT INTO rusty_activity_d1_import_fixture_manifest(day_utc,fingerprint,snapshot_at,section_counts_json,total_rows,snapshot_json,status) VALUES(?,?,?,?,?,?,'staged')",
      snapshot.dayUtc, fingerprint, snapshot.snapshotAt,
      JSON.stringify(sectionCounts), totalRows, JSON.stringify(snapshot)
    );
    if (crashAt === 'after-manifest') throw new Error('fixture-crash:after-manifest');

    for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
      for (const row of sectionRows.get(section)) {
        storage.sql.exec(
          'INSERT INTO rusty_activity_d1_import_fixture_rows(day_utc,fingerprint,section,record_key,row_json) VALUES(?,?,?,?,?)',
          snapshot.dayUtc, fingerprint, section, rowKey(section, row),
          JSON.stringify(row)
        );
      }
      if (crashAt === 'after-section:' + section) {
        throw new Error('fixture-crash:after-section:' + section);
      }
    }
    if (crashAt === 'before-commit') throw new Error('fixture-crash:before-commit');

    return Object.freeze({
      status: 'staged',
      dayUtc: snapshot.dayUtc,
      fingerprint,
      totalRows,
      sectionCounts: Object.freeze(sectionCounts)
    });
  });
}

export function readD1ActivitySnapshotFixtureImport(storage, dayUtc) {
  ensureFixtureStorage(storage);
  const tableNames = new Set(storage.sql.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name IN (?,?)",
    'rusty_activity_d1_import_fixture_manifest',
    'rusty_activity_d1_import_fixture_rows'
  ).map(row => row.name));
  if (tableNames.size === 0) return null;
  if (!tableNames.has('rusty_activity_d1_import_fixture_manifest') ||
      !tableNames.has('rusty_activity_d1_import_fixture_rows')) {
    fail('fixture-import-tables-incomplete');
  }
  const manifest = storage.sql.exec(
    'SELECT day_utc,fingerprint,snapshot_at,section_counts_json,total_rows,snapshot_json,status ' +
    'FROM rusty_activity_d1_import_fixture_manifest WHERE day_utc=?',
    dayUtc
  )[0] ?? null;
  if (!manifest) return null;
  const records = storage.sql.exec(
    'SELECT section,record_key,row_json FROM rusty_activity_d1_import_fixture_rows ' +
    'WHERE day_utc=? ORDER BY section,record_key',
    dayUtc
  );
  return Object.freeze({
    manifest: Object.freeze(manifest),
    records: Object.freeze(records.map(record => Object.freeze({
      section: record.section,
      recordKey: record.record_key,
      row: JSON.parse(record.row_json)
    })))
  });
}

export async function verifyD1ActivitySnapshotFixtureImport(storage, dayUtc) {
  const imported = readD1ActivitySnapshotFixtureImport(storage, dayUtc);
  if (!imported) return Object.freeze({ status: 'missing', dayUtc });
  const { manifest, records } = imported;
  let snapshot;
  let sectionCounts;
  try {
    snapshot = JSON.parse(manifest.snapshot_json);
    sectionCounts = JSON.parse(manifest.section_counts_json);
  } catch {
    fail('stored-snapshot-json-invalid');
  }
  const verification = await verifyD1ActivitySnapshot(snapshot);
  if (verification.fingerprint !== manifest.fingerprint ||
      snapshot.dayUtc !== manifest.day_utc ||
      snapshot.snapshotAt !== manifest.snapshot_at ||
      manifest.status !== 'staged') fail('stored-manifest-snapshot-mismatch');
  const expected = [];
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const rows = rowsFor(snapshot, section);
    if (sectionCounts[section] !== rows.length) fail('stored-section-count-mismatch:' + section);
    for (const row of rows) expected.push({
      section,
      recordKey: rowKey(section, row),
      rowJson: JSON.stringify(row)
    });
  }
  if (records.length !== expected.length || manifest.total_rows !== expected.length) {
    fail('stored-total-row-count-mismatch');
  }
  const actual = new Map(records.map(record => [
    JSON.stringify([record.section, record.recordKey]),
    JSON.stringify(record.row)
  ]));
  if (actual.size !== expected.length) fail('stored-duplicate-or-extra-row');
  for (const item of expected) {
    if (actual.get(JSON.stringify([item.section, item.recordKey])) !== item.rowJson) {
      fail('stored-row-content-mismatch:' + item.section);
    }
  }
  return Object.freeze({
    status: 'verified',
    dayUtc,
    fingerprint: verification.fingerprint,
    totalRows: expected.length,
    sectionCounts: Object.freeze(sectionCounts)
  });
}
