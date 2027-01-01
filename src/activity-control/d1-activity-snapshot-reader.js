import {
  D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS,
  fingerprintD1ActivitySnapshot,
  verifyD1ActivitySnapshot,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES
} from './d1-activity-snapshot.js';

const SOURCES = Object.freeze([
  { name: 'runtimeRecords', table: 'rusty_runtime_records', order: 'record_type,record_id', key: row => [row.record_type, row.record_id] },
  { name: 'usageReservations', table: 'rusty_usage_reservations', order: 'id', key: row => row.id },
  { name: 'communityActionReservations', table: 'rusty_community_action_reservations', order: 'idempotency_key', key: row => row.idempotency_key },
  { name: 'researchRecords', table: 'rusty_research_records', order: 'id', key: row => row.id },
  { name: 'researchSchedules', table: 'rusty_research_schedules', order: 'name', key: row => row.name },
  { name: 'learningRecords', table: 'rusty_learning_records', order: 'id', key: row => row.id },
  { name: 'researchScanCursors', table: 'rusty_research_scan_cursors', order: 'cursor_id', key: row => row.cursor_id },
  { name: 'researchHistoryGenerations', table: 'rusty_research_history_generations', order: 'kind', key: row => row.kind }
]);

function fail(code) {
  throw new Error('d1-activity-snapshot-export-' + code);
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function validIso(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(Date.parse(value)).toISOString() === value;
}

function resultRows(result, index) {
  if (result?.success === false || !Array.isArray(result?.results)) {
    fail('batch-result-invalid:' + index);
  }
  return result.results;
}

function makePages(source, rows, pageSize) {
  const pages = [];
  let cursor = null;
  if (rows.length === 0) {
    pages.push({ cursor: null, nextCursor: null, rowCount: 0, rows: [] });
  } else {
    for (let offset = 0; offset < rows.length; offset += pageSize) {
      const pageRows = rows.slice(offset, offset + pageSize);
      const hasMore = offset + pageRows.length < rows.length;
      const nextCursor = hasMore ? JSON.stringify(source.key(pageRows[pageRows.length - 1])) : null;
      if (nextCursor !== null && (nextCursor.length > 512 || nextCursor.trim() !== nextCursor)) {
        fail('cursor-invalid:' + source.name);
      }
      pages.push({ cursor, nextCursor, rowCount: pageRows.length, rows: pageRows });
      cursor = nextCursor;
    }
  }
  if (pages.length > 256) fail('page-limit-exceeded:' + source.name);
  return {
    complete: true,
    rowCount: rows.length,
    sourceCount: rows.length,
    pages
  };
}

/**
 * Export a complete, bounded D1 activity snapshot using one transactional D1
 * batch. Counts and rows are read together, so a concurrent writer cannot
 * produce a mixed-generation export. This function performs reads only.
 */
export async function readD1ActivitySnapshot(db, {
  dayUtc,
  snapshotAt,
  pageSize = 200,
  maxSnapshotBytes = 64 * 1024 * 1024
} = {}) {
  if (!db || typeof db.prepare !== 'function' || typeof db.batch !== 'function') {
    fail('transactional-batch-required');
  }
  if (!validDay(dayUtc) || !validIso(snapshotAt) || snapshotAt.slice(0, 10) !== dayUtc) {
    fail('snapshot-time-invalid');
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 80 || pageSize > 500) {
    fail('page-size-out-of-range');
  }
  if (!Number.isSafeInteger(maxSnapshotBytes) || maxSnapshotBytes < 1024 ||
      maxSnapshotBytes > 128 * 1024 * 1024) {
    fail('byte-limit-out-of-range');
  }

  const statements = [];
  for (const source of SOURCES) {
    const limit = D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS[source.name];
    statements.push(db.prepare('SELECT COUNT(*) AS count FROM ' + source.table));
    statements.push(db.prepare('SELECT * FROM ' + source.table + ' ORDER BY ' +
      source.order + ' LIMIT ?').bind(limit + 1));
  }
  statements.push(db.prepare(
    'SELECT record_type, COUNT(*) AS count FROM rusty_runtime_records GROUP BY record_type ORDER BY record_type'
  ));

  let batch;
  try {
    batch = await db.batch(statements);
  } catch {
    fail('transactional-read-failed');
  }
  if (!Array.isArray(batch) || batch.length !== statements.length) fail('batch-result-count-mismatch');

  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, 0])
    ),
  };

  for (let index = 0; index < SOURCES.length; index += 1) {
    const source = SOURCES[index];
    const limit = D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS[source.name];
    const countRows = resultRows(batch[index * 2], index * 2);
    const dataRows = resultRows(batch[index * 2 + 1], index * 2 + 1);
    const sourceCount = countRows[0]?.count;
    if (!Number.isSafeInteger(sourceCount) || sourceCount < 0) {
      fail('source-count-invalid:' + source.name);
    }
    if (sourceCount > limit || dataRows.length > limit) fail('section-limit-exceeded:' + source.name);
    if (dataRows.length !== sourceCount) fail('source-count-mismatch:' + source.name);
    snapshot[source.name] = makePages(source, dataRows, pageSize);
  }

  const inventoryRows = resultRows(batch[batch.length - 1], batch.length - 1);
  for (const row of inventoryRows) {
    if (typeof row.record_type !== 'string' || !row.record_type ||
        !Number.isSafeInteger(row.count) || row.count < 0 ||
        Object.hasOwn(snapshot.recordTypeInventory, row.record_type)) {
      fail('record-type-inventory-invalid');
    }
    snapshot.recordTypeInventory[row.record_type] = row.count;
  }

  const encodedBytes = new TextEncoder().encode(JSON.stringify(snapshot)).byteLength;
  if (encodedBytes > maxSnapshotBytes) fail('snapshot-byte-limit-exceeded');
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  await verifyD1ActivitySnapshot(snapshot);
  return Object.freeze(snapshot);
}

export const D1_ACTIVITY_SNAPSHOT_EXPORT_SOURCES = Object.freeze(
  SOURCES.map(({ name, table, order }) => Object.freeze({ name, table, order }))
);
