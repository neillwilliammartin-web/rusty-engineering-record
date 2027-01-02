import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createD1CommunityActionBudgetRepository, createD1CommunityActionBudgetQueryCatalogueEntries } from '../../src/research/d1-community-action-budget.js';
import { createD1QueryCatalogue, createD1UsageMeter, createMeteredD1Database } from '../../src/persistence/d1-usage-meter.js';


test('community reservation window catalogue rejects invalid bindings before provider prepare', () => {
  const queryCatalogue = createD1QueryCatalogue(createD1CommunityActionBudgetQueryCatalogueEntries());
  let providerPrepareCalls = 0;
  const preparedSql = [];
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      preparedSql.push(sql);
      return { bind() { return this; }, async all() { return { results: [] }; } };
    }
  };
  const metered = createMeteredD1Database(db, createD1UsageMeter(), { queryCatalogue });
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-window-read', '2026-12-30', 'unknown-bucket', 2),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-window-read', '2026-02-30', 'ordinary_comment', 51),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('daily-usage-reservation-window-read', '2026-12-30', 'unexpected'),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-budget-snapshot-read', '2026-12-30', '2026-12-29'),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-reconciliation-read', JSON.stringify(['ok', 7])),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-mark-uncertain', 'not-a-time', 'key-1'),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-reconciliation-update',
      JSON.stringify(['ok']), JSON.stringify([]), 'not-a-time',
      JSON.stringify([]), 'not-a-time', JSON.stringify(['ok']), JSON.stringify([])),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-settle', '2026-12-30T00:00:00.000Z',
      '2026-12-30T00:00:01.000Z', 'key-1'),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-release', 'not-a-time', 'key-1'),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-by-key-read', ''),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-by-key-read', 'x'.repeat(257)),
    /bindings-not-admitted/
  );
  assert.equal(providerPrepareCalls, 0, 'invalid query bindings must be denied before provider prepare');
  metered.prepareAdmitted('community-reservation-window-read', '2026-12-30', 'ordinary_comment', 51);
  metered.prepareAdmitted('community-budget-snapshot-read', '2026-12-30', '2026-12-30');
  metered.prepareAdmitted('community-reconciliation-read', JSON.stringify(['key-1']));
  metered.prepareAdmitted('community-reservation-by-key-read', 'key-1');
  assert.equal(providerPrepareCalls, 4, 'valid bindings should prepare exact catalogue statements');
  assert.ok(preparedSql[2].endsWith('LIMIT 2000'),
    'community reconciliation reads must state their 2000-key input cap');
});


test('community reservation INSERT and shared usage aggregate catalogue reject invalid bindings before provider prepare', () => {
  const queryCatalogue = createD1QueryCatalogue(createD1CommunityActionBudgetQueryCatalogueEntries());
  let providerPrepareCalls = 0;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      return { bind() { return this; }, async all() { return { results: [] }; } };
    }
  };
  const metered = createMeteredD1Database(db, createD1UsageMeter(), { queryCatalogue });
  const validInsert = [
    'reservation-key', '2026-12-30', 'ordinary_comment', 'thread-participation',
    '2026-12-30T14:00:00.000Z', '2026-12-30T14:00:00.000Z',
    '2026-12-30', 'ordinary_comment', '2026-12-30', 'ordinary_comment',
    '2026-12-30', 'ordinary_comment', 50, 'reservation-key',
    'ordinary_comment', '2026-12-30', '2026-12-30', '2026-12-30', '2026-12-30', 50
  ];
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-insert', ...validInsert.slice(0, 19)),
    /bindings-not-admitted/
  );
  const wrongAction = [...validInsert];
  wrongAction[3] = 'follow-agent';
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-insert', ...wrongAction),
    /bindings-not-admitted/
  );
  const wrongIdentity = [...validInsert];
  wrongIdentity[13] = 'different-key';
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-insert', ...wrongIdentity),
    /bindings-not-admitted/
  );
  const wrongDay = [...validInsert];
  wrongDay[18] = '2026-12-29';
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-insert', ...wrongDay),
    /bindings-not-admitted/
  );
  const wrongLimit = [...validInsert];
  wrongLimit[19] = 51;
  assert.throws(
    () => metered.prepareAdmitted('community-reservation-insert', ...wrongLimit),
    /bindings-not-admitted/
  );
  assert.throws(
    () => metered.prepareAdmitted('community-shared-usage-aggregate-read', '2026-02-30'),
    /bindings-not-admitted/
  );
  assert.equal(providerPrepareCalls, 0, 'invalid INSERT and aggregate bindings must be rejected before provider prepare');
  metered.prepareAdmitted('community-reservation-insert', ...validInsert);
  metered.prepareAdmitted('community-shared-usage-aggregate-read', '2026-12-30');
  assert.equal(providerPrepareCalls, 2, 'valid bindings should prepare the exact admitted SQL');
});

function sqliteD1WithMigrations() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql'
  ]) {
    database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  }
  const queries = [];
  return {
    database,
    queries,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() {
          queries.push({ sql, values: [...values] });
          return database.prepare(sql).get(...values) ?? null;
        },
        async all() {
          queries.push({ sql, values: [...values] });
          return { results: database.prepare(sql).all(...values) };
        },
        async run() {
          queries.push({ sql, values: [...values] });
          const result = database.prepare(sql).run(...values);
          return { meta: { changes: Number(result.changes) } };
        }
      };
    }
  };
}

function explainPlan(database, query) {
  return database.prepare('EXPLAIN QUERY PLAN ' + query.sql).all(...query.values)
    .map(row => row.detail).join('\\n');
}

function fakeD1() {
  const rows = new Map();
  const calls = [];
  let sharedCommitted = 0;
  const committed = (dayUtc, bucket) => [...rows.values()]
    .filter(row => row.day_utc === dayUtc && row.bucket === bucket && ['pending', 'uncertain', 'settled'].includes(row.status))
    .reduce((total, row) => total + row.amount, 0);
  return {
    rows,
    calls,
    setSharedCommitted(value) { sharedCommitted = value; },
    prepare(sql) {
      return { bind(...values) {
        calls.push({ sql, values });
        return {
          async first() {
            if (sql.startsWith('SELECT *')) return rows.get(values[0]) ?? null;
            if (sql.startsWith('INSERT INTO rusty_community_action_reservations')) {
              const [key, dayUtc, bucket, actionType, createdAt, updatedAt,
                checkDay, checkBucket, _checkDay2, _checkBucket2, _checkDay3, _checkBucket3,
                limit, checkKey, sharedBucket, sharedUsageDay, communityDay, _communityDay2,
                _communityDay3, sharedLimit] = values;
              const sharedWouldOverflow = sharedBucket === 'ordinary_comment' && sharedCommitted + committed(communityDay, 'ordinary_comment') + 1 > sharedLimit;
              if (rows.has(checkKey) || committed(checkDay, checkBucket) + 1 > limit || sharedWouldOverflow) return null;
              const row = { idempotency_key: key, day_utc: dayUtc, bucket, action_type: actionType, amount: 1, status: 'pending', created_at: createdAt, updated_at: updatedAt, settled_at: null };
              rows.set(key, row);
              return row;
            }
            if (sql.includes('FROM rusty_usage_reservations')) return { committed: sharedCommitted };
            return null;
          },
          async run() {
            if (sql.startsWith('UPDATE rusty_community_action_reservations')) {
              const key = values.at(-1);
              const row = rows.get(key);
              if (!row) return { meta: { changes: 0 } };
              if (sql.includes("status = 'uncertain'")) {
                if (row.status !== 'pending') return { meta: { changes: 0 } };
                row.status = 'uncertain'; row.updated_at = values[0];
              } else if (sql.includes("status = 'settled'")) {
                if (!['pending', 'uncertain'].includes(row.status)) return { meta: { changes: 0 } };
                row.status = 'settled'; row.updated_at = values[0]; row.settled_at = values[1];
              } else if (sql.includes("status = 'released'")) {
                if (!['pending', 'uncertain'].includes(row.status)) return { meta: { changes: 0 } };
                row.status = 'released'; row.updated_at = values[0];
              }
              return { meta: { changes: 1 } };
            }
            return { meta: { changes: 0 } };
          },
          async all() {
            if (sql.includes('INDEXED BY idx_rusty_usage_day_status') ||
                sql.includes('INDEXED BY idx_rusty_community_budget_day_bucket_status')) {
              return { results: [], meta: { rows_read: 0, rows_written: 0 } };
            }
            if (sql.startsWith('SELECT * FROM rusty_community_action_reservations')) {
              const row = rows.get(values[0]) ?? null;
              return { results: row ? [row] : [], meta: { rows_read: row ? 1 : 0, rows_written: 0 } };
            }
            if (sql.startsWith('INSERT INTO rusty_community_action_reservations')) {
              const [key, dayUtc, bucket, actionType, createdAt, updatedAt,
                checkDay, checkBucket, _checkDay2, _checkBucket2, _checkDay3, _checkBucket3,
                limit, checkKey, sharedBucket, sharedUsageDay, communityDay, _communityDay2,
                _communityDay3, sharedLimit] = values;
              const sharedWouldOverflow = sharedBucket === 'ordinary_comment' &&
                sharedCommitted + committed(communityDay, 'ordinary_comment') + 1 > sharedLimit;
              if (rows.has(checkKey) || committed(checkDay, checkBucket) + 1 > limit || sharedWouldOverflow) {
                return { results: [], meta: { rows_read: 2, rows_written: 0 } };
              }
              const row = {
                idempotency_key: key, day_utc: dayUtc, bucket, action_type: actionType,
                amount: 1, status: 'pending', created_at: createdAt,
                updated_at: updatedAt, settled_at: null
              };
              rows.set(key, row);
              return { results: [row], meta: { rows_read: 2, rows_written: 1 } };
            }
            if (sql.includes('FROM rusty_usage_reservations')) {
              return { results: [{ committed: sharedCommitted }], meta: { rows_read: 1, rows_written: 0 } };
            }
            if (sql.includes('GROUP BY bucket')) {
              const dayUtc = values[0];
              const result = [];
              for (const bucket of ['follow', 'ordinary_comment']) {
                const candidateLimit = bucket === 'follow' ? 4 : 51;
                const records = [...rows.values()]
                  .filter(row => row.day_utc === dayUtc && row.bucket === bucket &&
                    ['settled', 'pending', 'uncertain'].includes(row.status))
                  .slice(0, candidateLimit);
                if (!records.length) continue;
                result.push({ bucket, candidate_count: records.length,
                  used: records.filter(row => row.status === 'settled').reduce((sum, row) => sum + row.amount, 0),
                  pending: records.filter(row => row.status === 'pending').reduce((sum, row) => sum + row.amount, 0),
                  uncertain: records.filter(row => row.status === 'uncertain').reduce((sum, row) => sum + row.amount, 0) });
              }
              return { results: result, meta: { rows_read: rows.size, rows_written: 0 } };
            }
            return { results: [], meta: { rows_read: 0, rows_written: 0 } };
          }
        };
      } };
    }
  };
}

const now = '2026-12-07T12:00:00.000Z';

test('D1 adapter reserves capacity with one conditional INSERT statement', async () => {
  const db = fakeD1();
  const repository = createD1CommunityActionBudgetRepository(db);
  const results = await Promise.all(Array.from({ length: 5 }, (_, index) => repository.reserveCommunityAction({
    idempotencyKey: `f-${index}`, actionType: 'follow-agent', now
  })));
  assert.equal(results.filter(result => result.ok).length, 3);
  assert.equal(results.filter(result => !result.ok).length, 2);
  const insert = db.calls.find(call => call.sql.startsWith('INSERT INTO rusty_community_action_reservations'));
  assert.match(insert.sql, /SUM\(amount\)/u);
  assert.match(insert.sql, /RETURNING \*/u);
});

test('D1 adapter allows up to 50 joined discussion reservations', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1());
  for (let i = 0; i < 50; i++) {
    const result = await repository.reserveCommunityAction({ idempotencyKey: 'joined-' + i, actionType: 'thread-participation', now });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({ idempotencyKey: 'joined-overflow', actionType: 'thread-participation', now });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 50);
});


test('D1 adapter enforces 50 across 15 notification replies and 35 joined comments', async () => {
  const db = fakeD1();
  db.setSharedCommitted(15);
  const repository = createD1CommunityActionBudgetRepository(db);
  for (let i = 0; i < 35; i++) {
    const reserved = await repository.reserveCommunityAction({ idempotencyKey: 'mixed-' + i, actionType: 'thread-participation', now });
    assert.equal(reserved.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({ idempotencyKey: 'mixed-overflow', actionType: 'thread-participation', now });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 50);
  assert.equal(blocked.committed, 50);
  assert.equal(blocked.remaining, 0);
});


test('D1 adapter preserves pending and uncertain charges and only releases on confirmed absence', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1());
  await repository.reserveCommunityAction({ idempotencyKey: 'comment-1', actionType: 'thread-participation', now });
  await repository.markCommunityActionUncertain('comment-1', now);
  let snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.ordinary_comment.uncertain, 1);
  await assert.rejects(() => repository.releaseCommunityAction('comment-1', { now, verifiedNotVisible: false }), /public readback/u);
  await repository.releaseCommunityAction('comment-1', { now, verifiedNotVisible: true });
  snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.ordinary_comment.committed, 0);
});

test('D1 community snapshot fails closed when active rows exceed the hard candidate bound', async () => {
  const db = fakeD1();
  const repository = createD1CommunityActionBudgetRepository(db);
  for (let index = 0; index < 51; index++) {
    db.rows.set('overflow-' + index, {
      idempotency_key: 'overflow-' + index, day_utc: '2026-12-07',
      bucket: 'ordinary_comment', amount: 1, status: 'settled'
    });
  }
  await assert.rejects(
    () => repository.getCommunityActionBudgetSnapshot(now),
    /community-action-ordinary_comment-history-overflow/u
  );
  const snapshotQuery = db.calls.at(-1);
  assert.ok(snapshotQuery.sql.includes('LIMIT 4'));
  assert.ok(snapshotQuery.sql.includes('LIMIT 51'));
});

test('D1 adapter settles once and retains settled use in the daily count', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1());
  await repository.reserveCommunityAction({ idempotencyKey: 'follow-1', actionType: 'follow-agent', now });
  await repository.settleCommunityAction('follow-1', { now, verifiedVisible: true });
  await repository.settleCommunityAction('follow-1', { now, verifiedVisible: true });
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.follow.used, 1);
});

test('D1 idempotency returns an existing reservation instead of creating a second send slot', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1());
  const first = await repository.reserveCommunityAction({ idempotencyKey: 'same-key', actionType: 'follow-agent', now });
  const repeated = await repository.reserveCommunityAction({ idempotencyKey: 'same-key', actionType: 'follow-agent', now });
  assert.equal(first.reused, false);
  assert.equal(repeated.reused, true);
  assert.equal(repeated.reservation.status, 'pending');
  await assert.rejects(() => repository.reserveCommunityAction({ idempotencyKey: 'same-key', actionType: 'thread-participation', now }), /idempotency conflict/u);
});

test('D1 adapter cannot settle an action without verified public visibility', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1());
  await repository.reserveCommunityAction({ idempotencyKey: 'must-verify', actionType: 'follow-agent', now });
  await assert.rejects(() => repository.settleCommunityAction('must-verify', { now, verifiedVisible: false }), /public readback/u);
  await repository.settleCommunityAction('must-verify', { now, verifiedVisible: true });
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  assert.equal(snapshot.buckets.follow.used, 1);
});


test('community action allowance resets at UTC midnight without clearing an uncertain prior-day hold', async () => {
  const db = fakeD1();
  const repository = createD1CommunityActionBudgetRepository(db);
  const held = await repository.reserveCommunityAction({
    idempotencyKey: 'follow-before-midnight',
    actionType: 'follow-agent',
    now: '2026-12-14T23:59:59.000Z'
  });
  assert.equal(held.ok, true);
  await repository.markCommunityActionUncertain(
    'follow-before-midnight', '2026-12-14T23:59:59.500Z'
  );

  for (let index = 0; index < 3; index += 1) {
    const fresh = await repository.reserveCommunityAction({
      idempotencyKey: 'follow-after-midnight-' + index,
      actionType: 'follow-agent',
      now: new Date(Date.parse('2026-12-15T00:00:00.000Z') + index * 1000).toISOString()
    });
    assert.equal(fresh.ok, true);
  }
  const overLimit = await repository.reserveCommunityAction({
    idempotencyKey: 'follow-after-midnight-over-limit',
    actionType: 'follow-agent',
    now: '2026-12-15T00:00:04.000Z'
  });
  assert.equal(overLimit.ok, false);

  const yesterday = await repository.getCommunityActionBudgetSnapshot('2026-12-14T23:59:59.999Z');
  const today = await repository.getCommunityActionBudgetSnapshot('2026-12-15T00:00:04.000Z');
  assert.equal(yesterday.buckets.follow.uncertain, 1);
  assert.equal(yesterday.buckets.follow.committed, 1);
  assert.equal(today.buckets.follow.pending, 3);
  assert.equal(today.buckets.follow.remaining, 0);
  assert.equal(db.rows.size, 4, 'midnight changes the daily partition; it does not delete historical reservations');
});

test('community action budget repository reports D1 usage through the shared meter adapter', async () => {
  const meter = createD1UsageMeter();
  const queryCatalogue = createD1QueryCatalogue(createD1CommunityActionBudgetQueryCatalogueEntries());
  const repository = createD1CommunityActionBudgetRepository(
    createMeteredD1Database(fakeD1(), meter, { queryCatalogue })
  );
  const reserved = await repository.reserveCommunityAction({
    idempotencyKey: 'metered-community-action',
    actionType: 'follow-agent',
    now
  });

  assert.equal(reserved.ok, true);
  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 2,
    rowsWritten: 1,
    queryCount: 3,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});


test('community reservation overflow fails closed before the aggregate INSERT', async () => {
  const db = sqliteD1WithMigrations();
  const insert = db.database.prepare(`INSERT INTO rusty_community_action_reservations
    (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at)
    VALUES (?,'2026-12-07','ordinary_comment','thread-participation',1,'settled',?,?,?)`);
  for (let index = 0; index < 51; index += 1) {
    insert.run(`legacy-community-overflow-${index}`, now, now, now);
  }
  const repository = createD1CommunityActionBudgetRepository(db);
  await assert.rejects(
    repository.getCommunityActionBudgetSnapshot(now),
    /community-action-ordinary_comment-history-overflow/u
  );
  await assert.rejects(
    repository.reserveCommunityAction({
      idempotencyKey: 'must-not-run-unbounded-community-aggregate',
      actionType: 'thread-participation',
      now
    }),
    /community-action-ordinary_comment-history-overflow/u
  );
  assert.equal(
    db.queries.some(query => query.sql.startsWith('INSERT INTO rusty_community_action_reservations')),
    false,
    'the overflow sentinel must reject before the conditional aggregate INSERT executes'
  );
});

test('community budget snapshot and reservation use existing composite indexes on large history', async () => {
  const db = sqliteD1WithMigrations();
  const insertCommunity = db.database.prepare(`INSERT INTO rusty_community_action_reservations
    (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at)
    VALUES (?,?,?,?,1,?,?,?,NULL)`);
  const insertUsage = db.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  for (let index = 0; index < 10020; index += 1) {
    const day = index < 10013 ? now.slice(0, 10) : '2026-12-06';
    const bucket = index < 10003 ? 'follow' : 'ordinary_comment';
    const actionType = bucket === 'follow' ? 'follow-agent' : 'thread-participation';
    const status = index < 10000 ? 'released' : ['pending', 'uncertain', 'settled'][index % 3];
    const key = `history-${index}`;
    insertCommunity.run(key, day, bucket, actionType, status, now, now);
    const usageDay = index < 20 ? day : `2026-11-${String(1 + (index % 28)).padStart(2, '0')}`;
    insertUsage.run(
      `usage-${index}`, 'ai', JSON.stringify(['commentReplyAttempts']), 1, null,
      `job-${index}`, usageDay, status === 'settled' ? 'settled' : 'pending', now, now, 'estimated'
    );
  }

  const repository = createD1CommunityActionBudgetRepository(db);
  const benchmarkNow = now;
  const reserved = await repository.reserveCommunityAction({
    idempotencyKey: 'query-plan-comment-reservation',
    actionType: 'thread-participation',
    now: benchmarkNow
  });
  assert.equal(reserved.ok, true);
  const snapshot = await repository.getCommunityActionBudgetSnapshot(benchmarkNow);
  assert.equal(snapshot.buckets.ordinary_comment.committed, 11);

  const idempotencyLookup = db.queries.find(query =>
    /^SELECT \* FROM rusty_community_action_reservations\s+WHERE idempotency_key = \? LIMIT 1$/u.test(
      query.sql.trim().replace(/\s+/gu, ' ')
    ));
  const reservationInsert = db.queries.find(query =>
    query.sql.startsWith('INSERT INTO rusty_community_action_reservations'));
  const snapshotQuery = db.queries.find(query => query.sql.includes('GROUP BY bucket'));
  assert.ok(idempotencyLookup, 'reservation reuse must perform an exact idempotency-key lookup');
  assert.deepEqual(idempotencyLookup.values, ['query-plan-comment-reservation'],
    'the indexed lookup must bind the exact reservation identity, not a broad or interpolated predicate');
  assert.ok(reservationInsert);
  assert.ok(snapshotQuery);

  const idempotencyPlan = explainPlan(db.database, idempotencyLookup);
  const insertPlan = explainPlan(db.database, reservationInsert);
  const snapshotPlan = explainPlan(db.database, snapshotQuery);
  assert.match(idempotencyPlan, /sqlite_autoindex_rusty_community_action_reservations_1/u,
    'the primary-key idempotency lookup must use SQLite’s unique primary-key index');
  assert.match(insertPlan, /idx_rusty_community_budget_day_bucket_status/u);
  assert.match(insertPlan, /idx_rusty_usage_day_bucket_status|idx_rusty_usage_day_status/u);
  assert.match(snapshotPlan, /idx_rusty_community_budget_day_bucket_status/u);
  const activeBucketIndexSeeks = snapshotPlan.split('idx_rusty_community_budget_day_bucket_status').length - 1;
  assert.equal(activeBucketIndexSeeks, 2,
    'the two bounded bucket CTEs must use the existing composite index');
  assert.match(snapshotQuery.sql, /LIMIT 4/u);
  assert.match(snapshotQuery.sql, /LIMIT 51/u);
  const insertBucketIndexSeeks = insertPlan.match(
    /SEARCH rusty_community_action_reservations USING (?:COVERING )?INDEX idx_rusty_community_budget_day_bucket_status \(day_utc=\? AND bucket=\? AND status=\?\)/gu
  ) ?? [];
  assert.ok(insertBucketIndexSeeks.length >= 2,
    'both community aggregate branches must use the existing composite index; the planner may report repeated CTE seeks');
  assert.doesNotMatch(insertPlan, /SCAN rusty_community_action_reservations(?! USING INDEX)/u);
  assert.doesNotMatch(snapshotPlan, /SCAN rusty_community_action_reservations(?! USING INDEX)/u);


});


test('ordinary-comment admission fails closed before shared JSON aggregation when usage history exceeds 1,000 rows', async () => {
  const db = sqliteD1WithMigrations();
  const insertUsage = db.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks','["commentReplyAttempts"]',1,NULL,?,'2026-12-07','released',?,?,NULL)`);
  for (let index = 0; index < 1001; index += 1) {
    insertUsage.run(`legacy-usage-${index}`, `legacy-job-${index}`, now, now);
  }
  const repository = createD1CommunityActionBudgetRepository(db);
  await assert.rejects(
    repository.reserveCommunityAction({
      idempotencyKey: 'must-not-aggregate-overflow-history',
      actionType: 'thread-participation',
      now
    }),
    /daily-usage-reservation-history-overflow/u
  );
  assert.equal(
    db.queries.some(query => query.sql.startsWith('INSERT INTO rusty_community_action_reservations')),
    false,
    'the over-cap sentinel must reject before the conditional reservation insert and its shared JSON aggregate'
  );
  assert.equal(
    db.queries.filter(query => query.sql.includes('INDEXED BY idx_rusty_usage_day_status')).length,
    1,
    'the only same-day usage scan is the indexed 1,001-row sentinel'
  );
});


test('ordinary-comment admission rejects oversized usage JSON chains before aggregation', async () => {
  const db = sqliteD1WithMigrations();
  db.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks',?,1,NULL,?,'2026-12-07','released',?,?,NULL)`)
    .run('legacy-oversized-chain', JSON.stringify(['a','b','c','d']), 'legacy-job', now, now);
  const repository = createD1CommunityActionBudgetRepository(db);
  await assert.rejects(
    repository.reserveCommunityAction({
      idempotencyKey: 'must-not-expand-oversized-chain',
      actionType: 'thread-participation',
      now
    }),
    /usage-reservation-chain-depth-exceeded/u
  );
  assert.equal(
    db.queries.some(query => query.sql.startsWith('INSERT INTO rusty_community_action_reservations')),
    false,
    'the chain-depth guard must reject before the conditional shared JSON aggregate'
  );
});

 
test('ordinary-comment admission rejects oversized legacy chain payloads before aggregation', async () => {
  const db = sqliteD1WithMigrations();
  db.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks',?,1,NULL,?,'2026-12-07','released',?,?,NULL)`)
    .run('legacy-long-chain-payload', JSON.stringify(['x'.repeat(600)]), 'legacy-job', now, now);
  const repository = createD1CommunityActionBudgetRepository(db);
  await assert.rejects(
    repository.reserveCommunityAction({
      idempotencyKey: 'must-not-aggregate-long-chain-payload',
      actionType: 'thread-participation',
      now
    }),
    /usage-reservation-chain-size-exceeded/u
  );
  assert.equal(
    db.queries.some(query => query.sql.startsWith('INSERT INTO rusty_community_action_reservations')),
    false,
    'oversized legacy chain payloads must fail before shared JSON aggregation'
  );
});

 
test('concurrent ordinary-comment reservations share one community and usage history preflight', async () => {
  const db = sqliteD1WithMigrations();
  let communityPreflights = 0;
  let usagePreflights = 0;
  const originalPrepare = db.prepare.bind(db);
  db.prepare = sql => {
    if (sql.includes('SELECT idempotency_key FROM rusty_community_action_reservations')) communityPreflights += 1;
    if (sql.includes('SELECT id,substr(chain_json,1,513) AS chain_json_prefix')) usagePreflights += 1;
    return originalPrepare(sql);
  };
  const repository = createD1CommunityActionBudgetRepository(db);
  const results = await Promise.all(Array.from({ length: 50 }, (_, index) =>
    repository.reserveCommunityAction({
      idempotencyKey: `parallel-comment-${index}`,
      actionType: 'thread-participation',
      now
    })
  ));
  assert.equal(results.filter(result => result.ok).length, 50);
  assert.equal(communityPreflights, 1);
  assert.equal(usagePreflights, 1);
});


test('D1 repository lists exact bounded active community reservation rows for seed reconciliation', async () => {
  const db = sqliteD1WithMigrations();
  const insert = db.database.prepare(`INSERT INTO rusty_community_action_reservations
    (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at)
    VALUES (?,?,?,?,1,?,?,?,?)`);
  insert.run('thread-pending', '2026-12-07', 'ordinary_comment', 'thread-participation',
    'pending', now, now, null);
  insert.run('thread-uncertain', '2026-12-07', 'ordinary_comment', 'thread-participation',
    'uncertain', now, now, null);
  insert.run('thread-settled', '2026-12-07', 'ordinary_comment', 'thread-participation',
    'settled', now, now, now);
  insert.run('follow-settled', '2026-12-07', 'follow', 'follow-agent',
    'settled', now, now, now);
  insert.run('thread-released', '2026-12-07', 'ordinary_comment', 'thread-participation',
    'released', now, now, null);

  const repository = createD1CommunityActionBudgetRepository(db);
  const reservations = await repository.listCommunityActionReservations('2026-12-07');
  assert.deepEqual(reservations.map(row => row.idempotencyKey).sort(), [
    'follow-settled', 'thread-pending', 'thread-settled', 'thread-uncertain'
  ]);
  assert.deepEqual(
    Object.fromEntries(reservations.map(row => [row.idempotencyKey, row.status])),
    {
      'thread-pending': 'pending',
      'thread-uncertain': 'uncertain',
      'thread-settled': 'settled',
      'follow-settled': 'settled'
    }
  );
  assert.ok(db.queries.some(query =>
    query.sql.includes('SELECT idempotency_key FROM rusty_community_action_reservations')));
  assert.ok(db.queries.some(query =>
    query.sql.includes('WHERE idempotency_key IN (SELECT value FROM json_each(?))')));
  assert.equal(
    db.queries.some(query => query.sql.startsWith('INSERT INTO rusty_community_action_reservations')),
    false,
    'seed enumeration must be read-only'
  );
});

test('D1 community reservation listing returns empty without detail read and holds bucket overflow', async () => {
  const emptyDb = sqliteD1WithMigrations();
  const emptyRepository = createD1CommunityActionBudgetRepository(emptyDb);
  assert.deepEqual(await emptyRepository.listCommunityActionReservations('2026-12-07'), []);
  assert.equal(
    emptyDb.queries.some(query => query.sql.includes('WHERE idempotency_key IN (SELECT value FROM json_each(?))')),
    false
  );

  const overflowDb = sqliteD1WithMigrations();
  const insert = overflowDb.database.prepare(`INSERT INTO rusty_community_action_reservations
    (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at)
    VALUES (?,?,'ordinary_comment','thread-participation',1,'pending',?,?,NULL)`);
  for (let index = 0; index < 51; index += 1) {
    insert.run('thread-overflow-' + index, '2026-12-07', now, now);
  }
  const overflowRepository = createD1CommunityActionBudgetRepository(overflowDb);
  await assert.rejects(
    overflowRepository.listCommunityActionReservations('2026-12-07'),
    /community-action-ordinary_comment-history-overflow/u
  );
  assert.equal(
    overflowDb.queries.some(query => query.sql.includes('WHERE idempotency_key IN (SELECT value FROM json_each(?))')),
    false,
    'overflow must fail before the detail read'
  );
});
