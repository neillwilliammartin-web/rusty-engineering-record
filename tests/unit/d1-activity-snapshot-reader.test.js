import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from '../helpers/d1.js';
import { readD1ActivitySnapshot, createD1ActivitySnapshotQueryCatalogueEntries } from '../../src/activity-control/d1-activity-snapshot-reader.js';
import { verifyD1ActivitySnapshot } from '../../src/activity-control/d1-activity-snapshot.js';
import { createD1HeartbeatReservationQueryCatalogue } from '../../src/persistence/d1-heartbeat-repository.js';
import { createD1CommunityActionBudgetQueryCatalogueEntries } from '../../src/research/d1-community-action-budget.js';
import { createD1ResearchQueryCatalogueEntries } from '../../src/research/d1-research-repository.js';
import { createMeteredD1Database } from '../../src/persistence/d1-usage-meter.js';

function meteredD1(db) {
  const queryCatalogue = createD1HeartbeatReservationQueryCatalogue([
    ...createD1CommunityActionBudgetQueryCatalogueEntries(),
    ...createD1ResearchQueryCatalogueEntries(),
    ...createD1ActivitySnapshotQueryCatalogueEntries()
  ]);
  const reservations = [];
  const meter = {
    reserveCost(cost) { reservations.push({ type: 'reserve', ...cost }); },
    recordQueryReservation(cost) { reservations.push({ type: 'query', ...cost }); },
    recordResult() {},
    recordUnknown() {},
    snapshot() { return {}; }
  };
  return {
    db: createMeteredD1Database(db, meter, { queryCatalogue }),
    reservations
  };
}

const dayUtc = '2027-01-01';
const at = '2027-01-01T12:00:00.000Z';

test('exports every D1 activity ledger in one bounded transaction and seals ordered pages', async () => {
  const db = createD1();
  const insert = db.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type,record_id,state,created_at,updated_at,payload_json)
    VALUES ('job',?,'queued',?,?,?)
  `);
  for (let index = 0; index < 81; index += 1) {
    const id = 'job-' + String(index).padStart(3, '0');
    const payload = JSON.stringify({ id, kind: 'ordinary-comment', payload: {} });
    await insert.bind(id, at, at, payload).run();
  }

  const metered = meteredD1(db);
  const snapshot = await readD1ActivitySnapshot(metered.db, { dayUtc, snapshotAt: at, pageSize: 80 });
  assert.equal(metered.reservations.filter(item => item.type === 'query').length, 8);
  assert.equal(metered.reservations.find(item => item.type === 'reserve').rowsRead, 63_108);
  assert.equal(metered.reservations.find(item => item.type === 'reserve').rowsWritten, 0);
  assert.equal(snapshot.runtimeRecords.complete, true);
  assert.equal(snapshot.runtimeRecords.sourceCount, 81);
  assert.equal(snapshot.runtimeRecords.rowCount, 81);
  assert.equal(snapshot.runtimeRecords.pages.length, 2);
  assert.equal(snapshot.runtimeRecords.pages[0].rowCount, 80);
  assert.equal(snapshot.runtimeRecords.pages[1].rowCount, 1);
  assert.equal(snapshot.runtimeRecords.pages[1].cursor, snapshot.runtimeRecords.pages[0].nextCursor);
  assert.equal(snapshot.recordTypeInventory.job, 81);
  assert.equal(snapshot.researchHistoryGenerations.rowCount, 4);
  assert.match(snapshot.fingerprint, /^[a-f0-9]{64}$/u);
  assert.equal((await verifyD1ActivitySnapshot(snapshot)).status, 'verified');
});

test('exports an empty activity ledger without treating absent record types as missing', async () => {
  const db = createD1();
  const metered = meteredD1(db);
  await db.prepare(`
    INSERT INTO rusty_community_action_reservations
      (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at)
    VALUES ('old-day','2026-12-31','ordinary_comment','thread-participation',1,'released',
      '2026-12-31T23:00:00.000Z','2026-12-31T23:00:00.000Z',NULL)
  `).run();
  await db.prepare(`
    INSERT INTO rusty_community_action_reservations
      (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at)
    VALUES ('current-day','2027-01-01','ordinary_comment','thread-participation',1,'released',
      '2027-01-01T11:00:00.000Z','2027-01-01T11:00:00.000Z',NULL)
  `).run();
  const snapshot = await readD1ActivitySnapshot(metered.db, { dayUtc, snapshotAt: at });
  assert.equal(metered.reservations.find(item => item.type === 'reserve').rowsRead, 63_108);
  assert.equal(snapshot.communityActionReservations.rowCount, 1);
  assert.equal(snapshot.communityActionReservations.pages[0].rows[0].idempotency_key, 'current-day');
  assert.equal(snapshot.runtimeRecords.rowCount, 0);
  assert.equal(snapshot.usageReservations.rowCount, 0);
  assert.equal(snapshot.communityActionReservations.rowCount, 0);
  assert.equal(snapshot.recordTypeInventory.job, 0);
  assert.equal((await verifyD1ActivitySnapshot(snapshot)).status, 'verified');
});

test('requires a transactional batch so an export cannot mix ledger generations', async () => {
  await assert.rejects(
    readD1ActivitySnapshot({ prepare() {}, batch() {} }, { dayUtc, snapshotAt: at }),
    /transactional-batch-required/u
  );
});

test('rejects a snapshot timestamp outside the declared UTC day', async () => {
  const db = createD1();
  await assert.rejects(
    readD1ActivitySnapshot(meteredD1(db), { dayUtc, snapshotAt: '2027-01-02T00:00:00.000Z' }),
    /snapshot-time-invalid/u
  );
});

test('rejects a section overflow sentinel before accepting an incomplete inventory', async () => {
  const calls = [];
  const db = {
    async batchAdmitted(specifications) {
      calls.push(specifications);
      return [
        Array.from({ length: 20_001 }, (_, index) => ({
          record_type: 'job', record_id: 'overflow-' + index
        })),
        [], [], [], [], [], [], []
      ];
    }
  };
  await assert.rejects(
    readD1ActivitySnapshot(db, { dayUtc, snapshotAt: at }),
    /section-limit-exceeded:runtimeRecords/u
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].length, 8);
});

test('rejects a byte-capped snapshot even when every row-count ceiling is respected', async () => {
  const db = createD1();
  const insert = db.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type,record_id,state,created_at,updated_at,payload_json)
    VALUES ('job',?,'queued',?,?,?)
  `);
  for (let index = 0; index < 81; index += 1) {
    const id = 'byte-cap-' + String(index).padStart(3, '0');
    const payload = JSON.stringify({
      id, kind: 'ordinary-comment', payload: { text: 'x'.repeat(64) }
    });
    await insert.bind(id, at, at, payload).run();
  }
  await assert.rejects(
    readD1ActivitySnapshot(meteredD1(db).db, {
      dayUtc, snapshotAt: at, pageSize: 80, maxSnapshotBytes: 1024
    }),
    /snapshot-byte-limit-exceeded/u
  );
});

test('exports only the reviewed query IDs and row ceilings for each required ledger', () => {
  const entries = createD1ActivitySnapshotQueryCatalogueEntries();
  assert.equal(entries.length, 8);
  assert.deepEqual(entries.map(entry => entry.id), [
    'activity-snapshot-runtimeRecords-rows-read',
    'activity-snapshot-usageReservations-rows-read',
    'activity-snapshot-communityActionReservations-rows-read',
    'activity-snapshot-researchRecords-rows-read',
    'activity-snapshot-researchSchedules-rows-read',
    'activity-snapshot-learningRecords-rows-read',
    'activity-snapshot-researchScanCursors-rows-read',
    'activity-snapshot-researchHistoryGenerations-rows-read'
  ]);
  assert(entries.every(entry => entry.costBound.rowsWritten === 0));
  assert(entries.every(entry => entry.costBound.rowsRead >= 1));
});
