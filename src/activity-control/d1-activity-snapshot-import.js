import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot,
  verifyD1ActivitySnapshot
} from './d1-activity-snapshot.js';

function fail(code) {
  throw new Error('d1-activity-snapshot-import-' + code);
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}

function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}

function json(value, code) {
  try {
    const encoded = JSON.stringify(value);
    if (typeof encoded !== 'string') fail(code);
    return encoded;
  } catch {
    fail(code);
  }
}

function parse(value, code) {
  try { return JSON.parse(value); } catch { fail(code); }
}

async function digest(value) {
  const bytes = new TextEncoder().encode(json(value, 'page-serialization-failed'));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

function validateStorage(storage) {
  if (storage?.fixtureOnly !== true || !storage.sql ||
      typeof storage.sql.exec !== 'function' ||
      typeof storage.transactionSync !== 'function') {
    throw new TypeError('fixture-only SQLite storage is required');
  }
}

function manifestFor(snapshot, verification, pageDigests) {
  return {
    version: 1,
    dayUtc: verification.dayUtc,
    snapshotAt: verification.snapshotAt,
    fingerprint: verification.fingerprint,
    recordTypeInventory: snapshot.recordTypeInventory,
    counts: verification.counts,
    sections: Object.fromEntries(D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.map(name => [
      name, {
        complete: snapshot[name].complete,
        rowCount: snapshot[name].rowCount,
        sourceCount: snapshot[name].sourceCount,
        pages: snapshot[name].pages.map((page, index) => ({
          digest: pageDigests[name][index],
          cursor: page.cursor,
          nextCursor: page.nextCursor,
          rowCount: page.rowCount
        }))
      }
    ]))
  };
}

function reconstruct(manifest, pageRows) {
  const snapshot = {
    version: manifest.version,
    dayUtc: manifest.dayUtc,
    snapshotAt: manifest.snapshotAt,
    recordTypeInventory: manifest.recordTypeInventory
  };
  for (const name of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const section = manifest.sections[name];
    const pages = section.pages.map((expected, index) => {
      const saved = pageRows.find(row => row.section === name && row.page_index === index);
      if (!saved || saved.page_digest !== expected.digest) fail('page-missing-or-conflicting:' + name);
      const page = parse(saved.page_json, 'stored-page-corrupt');
      if (page.cursor !== expected.cursor || page.nextCursor !== expected.nextCursor ||
          page.rowCount !== expected.rowCount || !Array.isArray(page.rows) ||
          page.rows.length !== expected.rowCount) fail('page-manifest-mismatch:' + name);
      return page;
    });
    snapshot[name] = {
      complete: section.complete,
      rowCount: section.rowCount,
      sourceCount: section.sourceCount,
      pages
    };
  }
  snapshot.fingerprint = manifest.fingerprint;
  return snapshot;
}

/**
 * Offline-only, resumable staging store for a verified D1 activity snapshot.
 * Imported records remain quarantined in staging: this store does not seed
 * budgets, create claims, or make any public action executable.
 */
export function createD1ActivitySnapshotImportStore(storage, {
  maxSnapshotBytes: defaultMaxSnapshotBytes = 64 * 1024 * 1024
} = {}) {
  validateStorage(storage);
  if (!Number.isSafeInteger(defaultMaxSnapshotBytes) || defaultMaxSnapshotBytes < 1024 ||
      defaultMaxSnapshotBytes > 128 * 1024 * 1024) {
    throw new TypeError('D1 snapshot import byte ceiling is invalid');
  }
  const sql = storage.sql;
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_d1_snapshot_imports (day_utc TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, manifest_json TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN (\'staging\',\'complete\')), created_at TEXT NOT NULL, completed_at TEXT)');
  sql.exec('CREATE TABLE IF NOT EXISTS rusty_d1_snapshot_import_pages (day_utc TEXT NOT NULL, fingerprint TEXT NOT NULL, section TEXT NOT NULL, page_index INTEGER NOT NULL, page_digest TEXT NOT NULL, page_json TEXT NOT NULL, PRIMARY KEY(day_utc,fingerprint,section,page_index))');

  function getManifest(dayUtc, fingerprint) {
    const record = one(sql,
      'SELECT fingerprint,manifest_json,status FROM rusty_d1_snapshot_imports WHERE day_utc=?',
      dayUtc);
    if (!record) fail('not-started');
    if (record.fingerprint !== fingerprint) fail('fingerprint-conflict');
    return { ...record, manifest: parse(record.manifest_json, 'manifest-corrupt') };
  }

  function listPages(dayUtc, fingerprint) {
    return rows(sql,
      'SELECT section,page_index,page_digest,page_json FROM rusty_d1_snapshot_import_pages WHERE day_utc=? AND fingerprint=? ORDER BY section,page_index',
      dayUtc, fingerprint);
  }

  async function readCompleteSnapshot(dayUtc) {
    if (!validDay(dayUtc)) throw new TypeError('invalid-day-utc');
    const record = one(sql,
      'SELECT fingerprint,manifest_json,status FROM rusty_d1_snapshot_imports WHERE day_utc=?',
      dayUtc);
    if (!record || record.status !== 'complete') fail('snapshot-not-complete');
    const manifest = parse(record.manifest_json, 'manifest-corrupt');
    const storedPages = listPages(dayUtc, record.fingerprint);
    const expectedPageCount = D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.reduce(
      (sum, name) => sum + manifest.sections[name].pages.length, 0);
    if (storedPages.length !== expectedPageCount) fail('stored-page-inventory-incomplete');
    const snapshot = reconstruct(manifest, storedPages);
    const verification = await verifyD1ActivitySnapshot(snapshot);
    if (verification.fingerprint !== record.fingerprint) fail('stored-fingerprint-mismatch');
    return Object.freeze({ snapshot, verification });
  }

  return Object.freeze({
    async begin(snapshot, { maxSnapshotBytes = defaultMaxSnapshotBytes } = {}) {
      if (!Number.isSafeInteger(maxSnapshotBytes) || maxSnapshotBytes < 1 ||
          maxSnapshotBytes > 128 * 1024 * 1024) {
        throw new TypeError('snapshot import byte ceiling is invalid');
      }
      const sourceSnapshot = parse(json(snapshot, 'snapshot-serialization-failed'),
        'snapshot-serialization-failed');
      const verification = await verifyD1ActivitySnapshot(sourceSnapshot);
      let encodedBytes = new TextEncoder().encode(json({
        version: sourceSnapshot.version,
        dayUtc: sourceSnapshot.dayUtc,
        snapshotAt: sourceSnapshot.snapshotAt,
        recordTypeInventory: sourceSnapshot.recordTypeInventory
      }, 'snapshot-header-serialization-failed')).byteLength;
      if (encodedBytes > maxSnapshotBytes) fail('snapshot-byte-limit-exceeded');
      const pageDigests = {};
      for (const name of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
        pageDigests[name] = [];
        for (const page of sourceSnapshot[name].pages) {
          encodedBytes += new TextEncoder().encode(
            json(page, 'page-serialization-failed')
          ).byteLength;
          if (encodedBytes > maxSnapshotBytes) fail('snapshot-byte-limit-exceeded');
          pageDigests[name].push(await digest(page));
        }
      }
      const manifest = manifestFor(sourceSnapshot, verification, pageDigests);
      const manifestJson = json(manifest, 'manifest-serialization-failed');
      encodedBytes += new TextEncoder().encode(manifestJson).byteLength;
      if (encodedBytes > maxSnapshotBytes) fail('snapshot-byte-limit-exceeded');
      const createdAt = sourceSnapshot.snapshotAt;
      return storage.transactionSync(() => {
        const existing = one(sql,
          'SELECT fingerprint,manifest_json,status FROM rusty_d1_snapshot_imports WHERE day_utc=?',
          verification.dayUtc);
        if (existing) {
          if (existing.fingerprint !== verification.fingerprint ||
              existing.manifest_json !== manifestJson) fail('fingerprint-conflict');
          return { status: existing.status, alreadyStarted: true };
        }
        sql.exec(
          'INSERT INTO rusty_d1_snapshot_imports(day_utc,fingerprint,manifest_json,status,created_at,completed_at) VALUES(?,?,?,\'staging\',?,NULL)',
          verification.dayUtc, verification.fingerprint, manifestJson, createdAt);
        return { status: 'staging', alreadyStarted: false };
      });
    },

    async appendPage({ dayUtc, fingerprint, section, pageIndex, page }) {
      if (!validDay(dayUtc) || !D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.includes(section) ||
          !Number.isSafeInteger(pageIndex) || pageIndex < 0 || !page || typeof page !== 'object') {
        throw new TypeError('invalid-snapshot-import-page');
      }
      const { manifest, status } = getManifest(dayUtc, fingerprint);
      if (status !== 'staging') return { status: 'complete', duplicate: true };
      const expected = manifest.sections[section]?.pages[pageIndex];
      if (!expected) fail('unexpected-page');
      // Serialize first, then hash and persist the same immutable value.
      const pageJson = json(page, 'page-serialization-failed');
      const pinnedPage = parse(pageJson, 'page-serialization-failed');
      const pageDigest = await digest(pinnedPage);
      if (pageDigest !== expected.digest || pinnedPage.cursor !== expected.cursor ||
          pinnedPage.nextCursor !== expected.nextCursor || pinnedPage.rowCount !== expected.rowCount ||
          !Array.isArray(pinnedPage.rows) || pinnedPage.rows.length !== expected.rowCount) {
        fail('page-does-not-match-manifest');
      }
      return storage.transactionSync(() => {
        const current = getManifest(dayUtc, fingerprint);
        if (current.status !== 'staging') return { status: 'complete', duplicate: true };
        const existing = one(sql,
          'SELECT page_digest,page_json FROM rusty_d1_snapshot_import_pages WHERE day_utc=? AND fingerprint=? AND section=? AND page_index=?',
          dayUtc, fingerprint, section, pageIndex);
        if (existing) {
          if (existing.page_digest !== pageDigest || existing.page_json !== pageJson) {
            fail('page-conflict');
          }
          return { status: 'staging', duplicate: true };
        }
        sql.exec(
          'INSERT INTO rusty_d1_snapshot_import_pages(day_utc,fingerprint,section,page_index,page_digest,page_json) VALUES(?,?,?,?,?,?)',
          dayUtc, fingerprint, section, pageIndex, pageDigest, pageJson);
        return { status: 'staging', duplicate: false };
      });
    },

    async finalize({ dayUtc, fingerprint, completedAt }) {
      if (!validDay(dayUtc) || typeof completedAt !== 'string' ||
          !Number.isFinite(Date.parse(completedAt)) ||
          new Date(Date.parse(completedAt)).toISOString() !== completedAt ||
          completedAt.slice(0, 10) !== dayUtc) throw new TypeError('invalid-snapshot-import-completion');
      const current = getManifest(dayUtc, fingerprint);
      if (current.status === 'complete') {
        await readCompleteSnapshot(dayUtc);
        return { status: 'complete', duplicate: true };
      }
      const pages = listPages(dayUtc, fingerprint);
      const expectedPageCount = D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS.reduce(
        (sum, name) => sum + current.manifest.sections[name].pages.length, 0);
      if (pages.length !== expectedPageCount) fail('page-inventory-incomplete');
      const snapshot = reconstruct(current.manifest, pages);
      const verification = await verifyD1ActivitySnapshot(snapshot);
      if (verification.fingerprint !== fingerprint) fail('final-fingerprint-mismatch');
      const result = storage.transactionSync(() => {
        const latest = getManifest(dayUtc, fingerprint);
        if (latest.status === 'complete') return { status: 'complete', duplicate: true };
        const latestPages = listPages(dayUtc, fingerprint);
        if (latestPages.length !== expectedPageCount ||
            latestPages.some((page, index) =>
              page.section !== pages[index]?.section ||
              page.page_index !== pages[index]?.page_index ||
              page.page_digest !== pages[index]?.page_digest ||
              page.page_json !== pages[index]?.page_json)) {
          fail('page-inventory-changed');
        }
        sql.exec(
          'UPDATE rusty_d1_snapshot_imports SET status=\'complete\',completed_at=? WHERE day_utc=? AND fingerprint=? AND status=\'staging\'',
          completedAt, dayUtc, fingerprint);
        return { status: 'complete', duplicate: false };
      });
      await readCompleteSnapshot(dayUtc);
      return result;
    },

    async readComplete(dayUtc) {
      return readCompleteSnapshot(dayUtc);
    },

    getStatus(dayUtc) {
      if (!validDay(dayUtc)) throw new TypeError('invalid-day-utc');
      const record = one(sql,
        'SELECT fingerprint,status,created_at,completed_at FROM rusty_d1_snapshot_imports WHERE day_utc=?',
        dayUtc);
      return record ? Object.freeze({ ...record }) : Object.freeze({ status: 'not-started' });
    }
  });
}
