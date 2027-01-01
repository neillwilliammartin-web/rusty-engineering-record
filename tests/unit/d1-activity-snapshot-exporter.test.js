import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS
} from '../../src/activity-control/d1-activity-snapshot.js';
import { exportD1ActivitySnapshot } from '../../src/activity-control/d1-activity-snapshot-exporter.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T18:40:00.000Z';
const generations = [
  'joined-discussion', 'joined-conversation',
  'muted-discussion', 'discussion-candidate'
].map(kind => ({ kind, generation: 0 }));

function fixtureRows() {
  return {
    runtimeRecords: [
      {
        record_type: 'job', record_id: 'job-1',
        created_at: at, updated_at: at, day_utc: dayUtc,
        payload_json: JSON.stringify({ id: 'job-1', kind: 'ordinary-comment' })
      },
      {
        record_type: 'notification', record_id: 'notification-1',
        created_at: at, updated_at: at, day_utc: dayUtc,
        payload_json: JSON.stringify({ id: 'notification-1' })
      }
    ],
    usageReservations: [],
    communityActionReservations: [],
    researchRecords: [],
    researchSchedules: [],
    learningRecords: [],
    researchScanCursors: [],
    researchHistoryGenerations: generations
  };
}

function fixtureSource(rows = fixtureRows(), overrides = {}) {
  const countReads = new Map();
  const calls = [];
  let closed = false;
  const source = {
    async openSnapshot() {
      calls.push(['open']);
      return { token: { id: 'fixture-token' }, revision: 'fixture-revision-1' };
    },
    async readSectionCount(token, section) {
      assert.equal(token.id, 'fixture-token');
      const count = (countReads.get(section) ?? 0) + 1;
      countReads.set(section, count);
      calls.push(['count', section, count]);
      const actual = rows[section].length;
      return overrides.count?.(section, count, actual) ?? actual;
    },
    async readSectionPage(token, section, { cursor, limit }) {
      assert.equal(token.id, 'fixture-token');
      calls.push(['page', section, cursor, limit]);
      if (overrides.page) return overrides.page(section, cursor, limit, rows[section]);
      const offset = cursor === null ? 0 : Number(cursor);
      const pageRows = rows[section].slice(offset, offset + limit);
      const nextOffset = offset + pageRows.length;
      return {
        rows: pageRows,
        nextCursor: nextOffset < rows[section].length ? String(nextOffset) : null
      };
    },
    async assertSnapshot(token, revision) {
      assert.equal(token.id, 'fixture-token');
      assert.equal(revision, 'fixture-revision-1');
      calls.push(['assert']);
      if (overrides.assertSnapshot) await overrides.assertSnapshot();
    },
    async closeSnapshot(token) {
      assert.equal(token.id, 'fixture-token');
      closed = true;
      calls.push(['close']);
    }
  };
  return { source, calls, isClosed: () => closed, countReads };
}

test('exports every required ledger with complete bounded pages and verifies the fingerprint', async () => {
  const fixture = fixtureSource();
  const { snapshot, verification } = await exportD1ActivitySnapshot(fixture.source, {
    dayUtc, snapshotAt: at, pageSize: 1
  });
  assert.equal(verification.status, 'verified');
  assert.equal(snapshot.sourceRevision, 'fixture-revision-1');
  assert.equal(snapshot.runtimeRecords.rowCount, 2);
  assert.equal(snapshot.runtimeRecords.pages.length, 2);
  assert.deepEqual(
    Object.keys(snapshot.recordTypeInventory).sort(),
    D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.slice().sort()
  );
  assert.equal(snapshot.recordTypeInventory.job, 1);
  assert.equal(snapshot.recordTypeInventory.notification, 1);
  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    assert.equal(snapshot[section].complete, true);
    assert.equal(snapshot[section].rowCount, snapshot[section].sourceCount);
    assert.equal(snapshot[section].pages.at(-1).nextCursor, null);
  }
  assert.equal(fixture.isClosed(), true);
});

test('rejects a source whose count changes during export and always closes its snapshot', async () => {
  const fixture = fixtureSource(fixtureRows(), {
    count: (section, read, actual) => section === 'runtimeRecords' && read === 2
      ? actual + 1 : actual
  });
  await assert.rejects(exportD1ActivitySnapshot(fixture.source, {
    dayUtc, snapshotAt: at, pageSize: 1
  }), /source-count-changed:runtimeRecords/u);
  assert.equal(fixture.isClosed(), true);
});

test('rejects a repeated source cursor rather than looping or accepting partial pages', async () => {
  const fixture = fixtureSource(fixtureRows(), {
    page: (section, cursor, limit, rows) => {
      if (section !== 'runtimeRecords') {
        return { rows, nextCursor: null };
      }
      return {
        rows: rows.slice(0, 1),
        nextCursor: cursor === null ? 'same-cursor' : 'same-cursor'
      };
    }
  });
  await assert.rejects(exportD1ActivitySnapshot(fixture.source, {
    dayUtc, snapshotAt: at, pageSize: 1
  }), /source-cursor-cycle:runtimeRecords/u);
  assert.equal(fixture.isClosed(), true);
});

test('rejects source row counts above the verifier section ceiling before paging', async () => {
  const fixture = fixtureSource(fixtureRows(), {
    count: (section, read, actual) => section === 'communityActionReservations'
      ? 501 : actual
  });
  await assert.rejects(exportD1ActivitySnapshot(fixture.source, {
    dayUtc, snapshotAt: at, pageSize: 20
  }), /source-count-invalid:communityActionReservations/u);
  assert.equal(fixture.isClosed(), true);
});

test('requires a source snapshot contract with revision validation and cleanup', async () => {
  await assert.rejects(exportD1ActivitySnapshot({}, {
    dayUtc, snapshotAt: at
  }), /snapshot-consistent D1 source/u);
  const fixture = fixtureSource();
  fixture.source.openSnapshot = async () => ({ token: {}, revision: '' });
  await assert.rejects(exportD1ActivitySnapshot(fixture.source, {
    dayUtc, snapshotAt: at
  }), /source-snapshot-token-invalid/u);
  assert.equal(fixture.isClosed(), true);
});
