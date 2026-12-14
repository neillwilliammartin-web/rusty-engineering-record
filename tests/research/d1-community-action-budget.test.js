import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1CommunityActionBudgetRepository } from '../../src/research/d1-community-action-budget.js';

function fakeD1({ sharedCommitted = 0 } = {}) {
  const rows = new Map();
  const calls = [];
  const committed = (dayUtc, bucket) => [...rows.values()]
    .filter(row => row.day_utc === dayUtc && row.bucket === bucket && ['pending', 'uncertain', 'settled'].includes(row.status))
    .reduce((total, row) => total + row.amount, 0);
  return {
    rows,
    calls,
    prepare(sql) {
      return { bind(...values) {
        calls.push({ sql, values });
        return {
          async first() {
            if (sql.startsWith('SELECT *')) return rows.get(values[0]) ?? null;
            if (sql.startsWith('INSERT INTO rusty_community_action_reservations')) {
              const [key, dayUtc, bucket, actionType, createdAt, updatedAt, checkDay, checkBucket, limit, checkKey] = values;
              const sharedBucket = values[10];
              const sharedDay = values[11];
              const joinedDay = values[12];
              const sharedLimit = values[13];
              if (rows.has(checkKey) || committed(checkDay, checkBucket) + 1 > limit ||
                  (sharedBucket === 'ordinary_comment' &&
                    (sharedDay !== dayUtc || joinedDay !== dayUtc ||
                      sharedCommitted + committed(joinedDay, 'ordinary_comment') + 1 > sharedLimit))) return null;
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
            if (sql.includes('GROUP BY bucket')) {
              const dayUtc = values[0];
              const result = [];
              for (const bucket of ['follow', 'ordinary_comment']) {
                const records = [...rows.values()].filter(row => row.day_utc === dayUtc && row.bucket === bucket);
                if (!records.length) continue;
                result.push({ bucket,
                  used: records.filter(row => row.status === 'settled').reduce((sum, row) => sum + row.amount, 0),
                  pending: records.filter(row => row.status === 'pending').reduce((sum, row) => sum + row.amount, 0),
                  uncertain: records.filter(row => row.status === 'uncertain').reduce((sum, row) => sum + row.amount, 0) });
              }
              return { results: result };
            }
            return { results: [] };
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
  assert.match(insert.sql, /rusty_usage_reservations/u);
  assert.match(insert.sql, /commentReplyAttempts/u);
  assert.match(insert.sql, /RETURNING \*/u);
});

test('D1 adapter allows up to 45 joined discussion reservations', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1());
  for (let i = 0; i < 45; i++) {
    const result = await repository.reserveCommunityAction({ idempotencyKey: 'joined-' + i, actionType: 'thread-participation', now });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({ idempotencyKey: 'joined-overflow', actionType: 'thread-participation', now });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 45);
});

test('D1 joined discussions can borrow unused notification capacity but stop at 45 combined actions', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1({ sharedCommitted: 14 }));
  for (let i = 0; i < 31; i++) {
    const result = await repository.reserveCommunityAction({
      idempotencyKey: 'borrowed-' + i, actionType: 'thread-participation', now
    });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({
    idempotencyKey: 'borrowed-overflow', actionType: 'thread-participation', now
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 45);
  assert.equal(blocked.reason, 'shared-daily-limit-reached');
  assert.equal(blocked.committed, 45);
  assert.equal(blocked.remaining, 0);
});

test('D1 joined discussions stop when notification replies have already used the shared 15 slots', async () => {
  const repository = createD1CommunityActionBudgetRepository(fakeD1({ sharedCommitted: 15 }));
  for (let i = 0; i < 30; i++) {
    const result = await repository.reserveCommunityAction({
      idempotencyKey: 'reserved-' + i, actionType: 'thread-participation', now
    });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({
    idempotencyKey: 'reserved-overflow', actionType: 'thread-participation', now
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.limit, 45);
  assert.equal(blocked.reason, 'shared-daily-limit-reached');
  assert.equal(blocked.committed, 45);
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
