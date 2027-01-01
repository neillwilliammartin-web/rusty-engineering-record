import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  fingerprintD1ActivitySnapshot,
  verifyD1ActivitySnapshot
} from './d1-activity-snapshot.js';

const SECTION_LIMITS = Object.freeze({
  runtimeRecords: 20_000,
  usageReservations: 10_000,
  communityActionReservations: 500,
  researchRecords: 20_000,
  researchSchedules: 500,
  learningRecords: 10_000,
  researchScanCursors: 2_000,
  researchHistoryGenerations: 100
});

function fail(code) {
  throw new Error('d1-activity-snapshot-export-' + code);
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const ms = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

function validIso(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(Date.parse(value)).toISOString() === value;
}

function validRevision(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 512 &&
    value.trim() === value && !/[\u0000-\u001f]/u.test(value);
}

function assertSource(source) {
  const methods = [
    'openSnapshot', 'readSectionCount', 'readSectionPage',
    'assertSnapshot', 'closeSnapshot'
  ];
  if (!source || typeof source !== 'object' ||
      methods.some(method => typeof source[method] !== 'function')) {
    throw new TypeError('a snapshot-consistent D1 source is required');
  }
}

export async function exportD1ActivitySnapshot(source, {
  dayUtc,
  snapshotAt = new Date().toISOString(),
  pageSize = 200
} = {}) {
  assertSource(source);
  if (!validDay(dayUtc) || !validIso(snapshotAt) ||
      snapshotAt.slice(0, 10) !== dayUtc) {
    throw new TypeError('a valid UTC day and matching snapshot timestamp are required');
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new TypeError('snapshot page size must be an integer from 1 to 200');
  }

  const opened = await source.openSnapshot();
  if (!opened || opened.token === undefined || opened.token === null) {
    fail('source-snapshot-token-invalid');
  }

  const token = opened.token;
  const revision = opened.revision;
  let primaryError = null;
  try {
    if (!validRevision(revision)) fail('source-snapshot-token-invalid');
    const counts = new Map();
    for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
      const count = await source.readSectionCount(token, section);
      if (!Number.isSafeInteger(count) || count < 0 ||
          count > SECTION_LIMITS[section] || count > pageSize * 256) {
        fail('source-count-invalid:' + section);
      }
      counts.set(section, count);
    }

    const snapshot = {
      version: 1,
      dayUtc,
      snapshotAt,
      sourceRevision: revision
    };

    for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
      const expectedCount = counts.get(section);
      const pages = [];
      const seenCursors = new Set();
      let cursor = null;
      let total = 0;
      let finished = false;

      for (let pageIndex = 0; pageIndex < 256; pageIndex += 1) {
        const result = await source.readSectionPage(token, section, {
          cursor, limit: pageSize
        });
        if (!result || typeof result !== 'object' ||
            !Array.isArray(result.rows) || result.rows.length > pageSize ||
            (result.nextCursor !== null &&
              (typeof result.nextCursor !== 'string' ||
               result.nextCursor.length < 1 || result.nextCursor.length > 512 ||
               result.nextCursor.trim() !== result.nextCursor))) {
          fail('source-page-invalid:' + section);
        }
        if (cursor !== null) {
          if (seenCursors.has(cursor)) fail('source-cursor-cycle:' + section);
          seenCursors.add(cursor);
        }
        if (result.rows.length === 0 && result.nextCursor !== null) {
          fail('source-empty-page-with-continuation:' + section);
        }
        pages.push({
          cursor,
          nextCursor: result.nextCursor,
          rowCount: result.rows.length,
          rows: result.rows
        });
        total += result.rows.length;
        if (total > expectedCount || total > SECTION_LIMITS[section]) {
          fail('source-row-overflow:' + section);
        }
        if (result.nextCursor === null) {
          finished = true;
          break;
        }
        if (seenCursors.has(result.nextCursor) || result.nextCursor === cursor) {
          fail('source-cursor-cycle:' + section);
        }
        cursor = result.nextCursor;
      }

      if (!finished) fail('source-page-limit-exceeded:' + section);
      if (total !== expectedCount) fail('source-row-count-mismatch:' + section);
      snapshot[section] = {
        complete: true,
        rowCount: total,
        sourceCount: expectedCount,
        pages
      };
    }

    // A source implementation must keep all page reads pinned to this revision.
    // Rechecking both the source token and counts catches expired snapshots and
    // accidental page reads from a newer D1 state.
    await source.assertSnapshot(token, revision);
    for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
      const finalCount = await source.readSectionCount(token, section);
      if (finalCount !== counts.get(section)) {
        fail('source-count-changed:' + section);
      }
    }

    const runtimeRows = snapshot.runtimeRecords.pages.flatMap(page => page.rows);
    const recordTypeCounts = new Map();
    for (const row of runtimeRows) {
      recordTypeCounts.set(row.record_type,
        (recordTypeCounts.get(row.record_type) ?? 0) + 1);
    }
    snapshot.recordTypeInventory = Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [
        type, recordTypeCounts.get(type) ?? 0
      ])
    );
    for (const [type, count] of recordTypeCounts) {
      if (!Object.hasOwn(snapshot.recordTypeInventory, type)) {
        snapshot.recordTypeInventory[type] = count;
      }
    }

    snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
    const verification = await verifyD1ActivitySnapshot(snapshot);
    return Object.freeze({ snapshot, verification });
  } catch (error) {
    primaryError = error;
    throw error;
  } finally {
    try {
      await source.closeSnapshot(token);
    } catch (closeError) {
      if (!primaryError) throw closeError;
    }
  }
}

export const D1_ACTIVITY_SNAPSHOT_EXPORT_SECTION_LIMITS = SECTION_LIMITS;
