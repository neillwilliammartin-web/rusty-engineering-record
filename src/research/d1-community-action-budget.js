import {
  COMMUNITY_ACTION_LIMITS,
  validateCommunityActionReservation,
  validateCommunityActionRelease,
  validateCommunityActionSettlement
} from '../domain/community-action-budget.js';

function assertDatabase(db) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('Cloudflare D1 binding is required');
}

function decode(row) {
  if (!row) return null;
  return {
    idempotencyKey: row.idempotency_key,
    dayUtc: row.day_utc,
    bucket: row.bucket,
    actionType: row.action_type,
    amount: row.amount,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    settledAt: row.settled_at ?? null
  };
}

export function createD1CommunityActionBudgetRepository(db) {
  assertDatabase(db);
  const first = (sql, ...values) => db.prepare(sql).bind(...values).first();
  const run = (sql, ...values) => db.prepare(sql).bind(...values).run();

  async function getByKey(key) {
    return decode(await first('SELECT * FROM rusty_community_action_reservations WHERE idempotency_key = ?', key));
  }

  return Object.freeze({
    getCommunityActionReservation(idempotencyKey) { return getByKey(idempotencyKey); },
    async reserveCommunityAction(input) {
      const request = validateCommunityActionReservation(input);
      const existing = await getByKey(request.idempotencyKey);
      if (existing) {
        if (existing.actionType !== request.actionType || existing.dayUtc !== request.dayUtc) {
          throw new Error('community action reservation idempotency conflict');
        }
        if (existing.status === 'released') throw new Error('released reservation requires a new attempt idempotency key');
        return { ok: true, reservation: existing, reused: true };
      }

      const inserted = await first(
        `INSERT INTO rusty_community_action_reservations
          (idempotency_key, day_utc, bucket, action_type, amount, status, created_at, updated_at, settled_at)
         SELECT ?, ?, ?, ?, 1, 'pending', ?, ?, NULL
         WHERE (
           SELECT COALESCE(SUM(amount), 0)
           FROM rusty_community_action_reservations
           WHERE day_utc = ? AND bucket = ? AND status IN ('pending', 'uncertain', 'settled')
         ) + 1 <= ?
         AND NOT EXISTS (
           SELECT 1 FROM rusty_community_action_reservations WHERE idempotency_key = ?
         )
         AND (
           ? != 'ordinary_comment'
           OR (
             COALESCE((
               SELECT SUM(CASE WHEN status = 'settled' THEN actual
                 WHEN status IN ('pending', 'unknown') THEN estimate ELSE 0 END)
               FROM rusty_usage_reservations, json_each(chain_json)
               WHERE day_utc = ? AND json_each.value = 'commentReplyAttempts'
             ), 0)
             +
             COALESCE((
               SELECT SUM(amount) FROM rusty_community_action_reservations
               WHERE day_utc = ? AND bucket = 'ordinary_comment'
                 AND status IN ('pending', 'uncertain', 'settled')
             ), 0)
             + 1 <= ?
           )
         )
         RETURNING *`,
        request.idempotencyKey, request.dayUtc, request.bucket, request.actionType,
        request.createdAt, request.createdAt, request.dayUtc, request.bucket,
        request.dailyLimit, request.idempotencyKey,
        request.bucket, request.dayUtc, request.dayUtc, request.dailyLimit
      );
      if (inserted) return { ok: true, reservation: decode(inserted), reused: false };

      // Another concurrent request may have won this idempotency key after our first read.
      const raced = await getByKey(request.idempotencyKey);
      if (raced) {
        if (raced.actionType !== request.actionType || raced.dayUtc !== request.dayUtc) {
          throw new Error('community action reservation idempotency conflict');
        }
        return { ok: true, reservation: raced, reused: true };
      }

      const snapshot = await this.getCommunityActionBudgetSnapshot(request.createdAt);
      const budget = snapshot.buckets[request.bucket];
      if (request.bucket === 'ordinary_comment') {
        const sharedUsage = await first(
          `SELECT COALESCE(SUM(CASE WHEN status = 'settled' THEN actual
            WHEN status IN ('pending', 'unknown') THEN estimate ELSE 0 END), 0) AS committed
           FROM rusty_usage_reservations, json_each(chain_json)
           WHERE day_utc = ? AND json_each.value = 'commentReplyAttempts'`,
          request.dayUtc
        );
        const combinedCommitted = Number(sharedUsage?.committed ?? 0) + Number(budget.committed ?? 0);
        if (combinedCommitted >= request.dailyLimit) {
          return { ok: false, reason: 'shared-daily-limit-reached', bucket: request.bucket,
            dayUtc: request.dayUtc, limit: request.dailyLimit, committed: combinedCommitted,
            remaining: Math.max(0, request.dailyLimit - combinedCommitted) };
        }
      }
      return { ok: false, reason: 'daily-limit-reached', bucket: request.bucket,
        dayUtc: request.dayUtc, limit: request.dailyLimit, committed: budget.committed,
        remaining: budget.remaining };
    },

    async markCommunityActionUncertain(idempotencyKey, now = new Date().toISOString()) {
      const key = String(idempotencyKey ?? '').trim();
      if (!key) throw new TypeError('idempotencyKey is required');
      const timestamp = new Date(Date.parse(now)).toISOString();
      const result = await run(
        `UPDATE rusty_community_action_reservations SET status = 'uncertain', updated_at = ?
         WHERE idempotency_key = ? AND status = 'pending'`, timestamp, key
      );
      const record = await getByKey(key);
      if (!record) throw new Error('community action reservation not found');
      if (record.status === 'uncertain') return record;
      if (record.status !== 'pending' || (result.meta?.changes ?? 0) !== 1) {
        throw new Error('only pending community action reservations can become uncertain');
      }
      return record;
    },

    async settleCommunityAction(idempotencyKey, { now = new Date().toISOString(), verifiedVisible } = {}) {
      validateCommunityActionSettlement(verifiedVisible);
      const key = String(idempotencyKey ?? '').trim();
      if (!key) throw new TypeError('idempotencyKey is required');
      const timestamp = new Date(Date.parse(now)).toISOString();
      await run(
        `UPDATE rusty_community_action_reservations
         SET status = 'settled', updated_at = ?, settled_at = ?
         WHERE idempotency_key = ? AND status IN ('pending', 'uncertain')`, timestamp, timestamp, key
      );
      const record = await getByKey(key);
      if (!record) throw new Error('community action reservation not found');
      if (record.status !== 'settled') throw new Error('community action reservation is not open');
      return record;
    },

    async releaseCommunityAction(idempotencyKey, { now = new Date().toISOString(), verifiedNotVisible } = {}) {
      validateCommunityActionRelease(verifiedNotVisible);
      const key = String(idempotencyKey ?? '').trim();
      if (!key) throw new TypeError('idempotencyKey is required');
      const timestamp = new Date(Date.parse(now)).toISOString();
      await run(
        `UPDATE rusty_community_action_reservations SET status = 'released', updated_at = ?
         WHERE idempotency_key = ? AND status IN ('pending', 'uncertain')`, timestamp, key
      );
      const record = await getByKey(key);
      if (!record) throw new Error('community action reservation not found');
      if (record.status !== 'released') throw new Error('community action reservation is not open');
      return record;
    },

    async getCommunityActionBudgetSnapshot(now = new Date().toISOString()) {
      const milliseconds = Date.parse(now);
      if (!Number.isFinite(milliseconds)) throw new TypeError('now must be a valid timestamp');
      const dayUtc = new Date(milliseconds).toISOString().slice(0, 10);
      const rows = await db.prepare(
        `SELECT bucket,
          COALESCE(SUM(CASE WHEN status = 'settled' THEN amount ELSE 0 END), 0) AS used,
          COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) AS pending,
          COALESCE(SUM(CASE WHEN status = 'uncertain' THEN amount ELSE 0 END), 0) AS uncertain
         FROM rusty_community_action_reservations WHERE day_utc = ? GROUP BY bucket`
      ).bind(dayUtc).all();
      const buckets = {};
      for (const bucket of Object.keys(COMMUNITY_ACTION_LIMITS)) {
        const row = (rows.results ?? []).find(item => item.bucket === bucket) ?? {};
        const used = Number(row.used ?? 0);
        const pending = Number(row.pending ?? 0);
        const uncertain = Number(row.uncertain ?? 0);
        const committed = used + pending + uncertain;
        const dailyLimit = COMMUNITY_ACTION_LIMITS[bucket];
        buckets[bucket] = { bucket, dayUtc, dailyLimit, used, pending, uncertain,
          committed, remaining: Math.max(0, dailyLimit - committed) };
      }
      return { dayUtc, buckets };
    }
  });
}
