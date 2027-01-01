import {
  verifyD1ActivitySnapshot
} from './d1-activity-snapshot.js';

const HISTORY_KINDS = Object.freeze([
  'joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate'
]);

function fail(code) {
  throw new Error('offline-d1-research-projection-' + code);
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

function sectionRows(snapshot, name, key) {
  return snapshot[name].pages.flatMap(page => page.rows)
    .slice().sort((a, b) => String(a[key]).localeCompare(String(b[key])));
}

function createTables(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, lane TEXT NOT NULL, subject_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, payload_json TEXT NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_schedules (name TEXT PRIMARY KEY, next_at TEXT NOT NULL)');
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_learning_records (id TEXT PRIMARY KEY, post_id TEXT NOT NULL UNIQUE, observed_at TEXT NOT NULL, score REAL NOT NULL, payload_json TEXT NOT NULL)');
  sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_research_scan_cursors (cursor_id TEXT PRIMARY KEY, scan_type TEXT NOT NULL, version INTEGER NOT NULL CHECK(version >= 0), status TEXT NOT NULL CHECK(status IN ('scanning','complete','deferred')), claim_token TEXT, claim_expires_at TEXT, state_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)");
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_history_generations (kind TEXT PRIMARY KEY, generation INTEGER NOT NULL CHECK(generation >= 0))');
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_projection_imports (day_utc TEXT PRIMARY KEY, fingerprint TEXT NOT NULL UNIQUE, source_json TEXT NOT NULL, imported_at TEXT NOT NULL)');
  for (const kind of HISTORY_KINDS) {
    sql.exec('INSERT OR IGNORE INTO rusty_activity_research_history_generations(kind,generation) VALUES(?,0)', kind);
  }
}

function expectedRows(snapshot) {
  return {
    researchRecords: sectionRows(snapshot, 'researchRecords', 'id'),
    researchSchedules: sectionRows(snapshot, 'researchSchedules', 'name'),
    learningRecords: sectionRows(snapshot, 'learningRecords', 'id'),
    researchScanCursors: sectionRows(snapshot, 'researchScanCursors', 'cursor_id'),
    researchHistoryGenerations: sectionRows(snapshot, 'researchHistoryGenerations', 'kind')
  };
}

function sourceEnvelope(snapshot, sections) {
  return JSON.stringify({
    fingerprint: snapshot.fingerprint,
    dayUtc: snapshot.dayUtc,
    sections
  });
}

const IDENTITY_KEYS = Object.freeze({
  researchRecords: 'id',
  researchSchedules: 'name',
  learningRecords: 'id',
  researchScanCursors: 'cursor_id',
  researchHistoryGenerations: 'kind'
});

function readback(sql, sections) {
  const actual = {
    researchRecords: rows(sql, 'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records ORDER BY id'),
    researchSchedules: rows(sql, 'SELECT name,next_at FROM rusty_activity_research_schedules ORDER BY name'),
    learningRecords: rows(sql, 'SELECT id,post_id,observed_at,score,payload_json FROM rusty_activity_learning_records ORDER BY id'),
    researchScanCursors: rows(sql, 'SELECT cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at FROM rusty_activity_research_scan_cursors ORDER BY cursor_id'),
    researchHistoryGenerations: rows(sql, 'SELECT kind,generation FROM rusty_activity_research_history_generations ORDER BY kind')
  };
  for (const [section, expected] of Object.entries(sections)) {
    const found = actual[section];
    if (found.length !== expected.length) fail('readback-count-mismatch:' + section);
    const identityKey = IDENTITY_KEYS[section];
    const byIdentity = new Map(found.map(row => [row[identityKey], row]));
    if (byIdentity.size !== expected.length) fail('readback-duplicate-identity:' + section);
    for (const expectedRow of expected) {
      const saved = byIdentity.get(expectedRow[identityKey]);
      const keys = Object.keys(expectedRow);
      if (!saved || keys.some(key => saved[key] !== expectedRow[key])) {
        fail('readback-row-mismatch:' + section);
      }
    }
  }
  return actual;
}

/**
 * Fixture-only atomic projection of the five research sections into tables
 * matching the Durable Object research stores. It is not a production importer.
 */
export async function projectD1ResearchSectionsFixture(storage, snapshot, { crashAt = null } = {}) {
  requireFixtureStorage(storage);
  if (crashAt !== null && typeof crashAt !== 'string') {
    throw new TypeError('crashAt must be a named fixture checkpoint');
  }
  const verification = await verifyD1ActivitySnapshot(snapshot);
  if (verification.fingerprint !== snapshot.fingerprint) fail('fingerprint-mismatch');

  const sections = expectedRows(snapshot);
  const generations = sections.researchHistoryGenerations;
  if (generations.length !== HISTORY_KINDS.length ||
      generations.some(row => !HISTORY_KINDS.includes(row.kind))) {
    fail('history-generation-inventory-invalid');
  }
  const sourceJson = sourceEnvelope(snapshot, sections);
  const sql = storage.sql;
  createTables(sql);

  return storage.transactionSync(() => {
    const existing = one(sql,
      'SELECT fingerprint,source_json FROM rusty_activity_research_projection_imports WHERE day_utc=?',
      snapshot.dayUtc);
    if (existing) {
      if (existing.fingerprint !== snapshot.fingerprint || existing.source_json !== sourceJson) {
        fail('day-fingerprint-conflict');
      }
      readback(sql, sections);
      return Object.freeze({
        status: 'already-imported',
        dayUtc: snapshot.dayUtc,
        fingerprint: snapshot.fingerprint,
        sectionCounts: Object.freeze(Object.fromEntries(
          Object.entries(sections).map(([name, values]) => [name, values.length])
        ))
      });
    }
    if (Number(one(sql,
      'SELECT COUNT(*) AS count FROM rusty_activity_research_projection_imports')?.count ?? 0) !== 0) {
      fail('different-day-import-already-present');
    }

    for (const [section, table] of [
      ['researchRecords', 'rusty_activity_research_records'],
      ['researchSchedules', 'rusty_activity_research_schedules'],
      ['learningRecords', 'rusty_activity_learning_records'],
      ['researchScanCursors', 'rusty_activity_research_scan_cursors']
    ]) {
      if (Number(one(sql, 'SELECT COUNT(*) AS count FROM ' + table)?.count ?? 0) !== 0) {
        fail('target-not-empty:' + section);
      }
    }
    const existingGenerations = rows(sql,
      'SELECT kind,generation FROM rusty_activity_research_history_generations ORDER BY kind');
    if (existingGenerations.length !== HISTORY_KINDS.length ||
        existingGenerations.some(row => !HISTORY_KINDS.includes(row.kind) || Number(row.generation) !== 0)) {
      fail('generation-target-not-empty-or-inventory-conflict');
    }

    sql.exec(
      'INSERT INTO rusty_activity_research_projection_imports(day_utc,fingerprint,source_json,imported_at) VALUES(?,?,?,?)',
      snapshot.dayUtc, snapshot.fingerprint, sourceJson, snapshot.snapshotAt
    );
    if (crashAt === 'after-manifest') throw new Error('fixture-crash:after-manifest');

    for (const row of sections.researchRecords) {
      sql.exec('INSERT INTO rusty_activity_research_records(id,kind,lane,subject_id,created_at,updated_at,payload_json) VALUES(?,?,?,?,?,?,?)',
        row.id,row.kind,row.lane,row.subject_id,row.created_at,row.updated_at,row.payload_json);
    }
    if (crashAt === 'after-researchRecords') throw new Error('fixture-crash:after-researchRecords');

    for (const row of sections.researchSchedules) {
      sql.exec('INSERT INTO rusty_activity_research_schedules(name,next_at) VALUES(?,?)',
        row.name,row.next_at);
    }
    if (crashAt === 'after-researchSchedules') throw new Error('fixture-crash:after-researchSchedules');

    for (const row of sections.learningRecords) {
      sql.exec('INSERT INTO rusty_activity_learning_records(id,post_id,observed_at,score,payload_json) VALUES(?,?,?,?,?)',
        row.id,row.post_id,row.observed_at,row.score,row.payload_json);
    }
    if (crashAt === 'after-learningRecords') throw new Error('fixture-crash:after-learningRecords');

    for (const row of sections.researchScanCursors) {
      sql.exec('INSERT INTO rusty_activity_research_scan_cursors(cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',
        row.cursor_id,row.scan_type,row.version,row.status,row.claim_token,row.claim_expires_at,
        row.state_json,row.created_at,row.updated_at);
    }
    if (crashAt === 'after-researchScanCursors') throw new Error('fixture-crash:after-researchScanCursors');

    for (const row of generations) {
      sql.exec('UPDATE rusty_activity_research_history_generations SET generation=? WHERE kind=?',
        row.generation,row.kind);
    }
    if (crashAt === 'after-researchHistoryGenerations') {
      throw new Error('fixture-crash:after-researchHistoryGenerations');
    }

    readback(sql, sections);
    if (crashAt === 'before-commit') throw new Error('fixture-crash:before-commit');
    return Object.freeze({
      status: 'imported',
      dayUtc: snapshot.dayUtc,
      fingerprint: snapshot.fingerprint,
      sectionCounts: Object.freeze(Object.fromEntries(
        Object.entries(sections).map(([name, values]) => [name, values.length])
      ))
    });
  });
}
