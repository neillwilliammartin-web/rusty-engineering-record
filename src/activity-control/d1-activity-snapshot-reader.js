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
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function validIso(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(Date.parse(value)).toISOString() === value;
}

function resultRows(result, index) {
  if (Array.isArray(result)) return result;
  if (result?.success === false || !Array.isArray(result?.results)) {
    fail('batch-result-invalid:' + index);
  }
  return result.results;
}

export function createD1ActivitySnapshotQueryCatalogueEntries() {
  return SOURCES.flatMap(source => {
    const limit = D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS[source.name] + 1;
    return [
      {
        id: 'activity-snapshot-' + source.name + '-count-read',
        sql: 'SELECT COUNT(*) AS count FROM (SELECT 1 FROM ' + source.table + ' LIMIT ?)',
        validateBindings: values => values.length === 1 && values[0] === limit
      },
      {
        id: 'activity-snapshot-' + source.name + '-rows-read',
        sql: 'SELECT * FROM ' + source.table + ' ORDER BY ' + source.order + ' LIMIT ?',
        validateBindings: values => values.length === 1 && values[0] === limit
      }
    ];
  });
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
  if (!db || typeof db.batchAdmitted !== 'function') {
    fail('admitted-transactional-batch-required');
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

  const specifications = [];
  for (const source of SOURCES) {
    const limit = D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS[source.name] + 1;
    specifications.push({
      queryId: 'activity-snapshot-' + source.name + '-count-read',
      values: [limit]
    });
    specifications.push({
      queryId: 'activity-snapshot-' + source.name + '-rows-read',
      values: [limit]
    });
  }

  let batch;
  try {
    batch = await db.batchAdmitted(specifications);
  } catch {
    fail('transactional-read-failed');
  }
  if (!Array.isArray(batch) || batch.length !== specifications.length) {
    fail('batch-result-count-mismatch');
  }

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

  const runtimeRows = snapshot.runtimeRecords.pages.flatMap(page => page.rows);
  for (const row of runtimeRows) {
    if (typeof row.record_type !== 'string' || !row.record_type) {
      fail('record-type-inventory-invalid');
    }
    snapshot.recordTypeInventory[row.record_type] =
      (snapshot.recordTypeInventory[row.record_type] ?? 0) + 1;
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
