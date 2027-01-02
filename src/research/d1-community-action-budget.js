import {
  COMMUNITY_ACTION_LIMITS,
  validateCommunityActionReservation,
  validateCommunityActionRelease,
  validateCommunityActionSettlement
} from '../domain/community-action-budget.js';
import { createD1QueryCatalogue } from '../persistence/d1-usage-meter.js';

const COMMUNITY_RESERVATION_WINDOW_SQL = `SELECT idempotency_key FROM rusty_community_action_reservations
         INDEXED BY idx_rusty_community_budget_day_bucket_status
         WHERE day_utc = ? AND bucket = ?
           AND status IN ('settled','pending','uncertain')
         LIMIT ?`;
const DAILY_USAGE_RESERVATION_WINDOW_SQL = `SELECT id,substr(chain_json,1,513) AS chain_json_prefix FROM rusty_usage_reservations
         INDEXED BY idx_rusty_usage_day_status WHERE day_utc = ?
         LIMIT 1001`;
const COMMUNITY_RECONCILIATION_READ_SQL = `SELECT * FROM rusty_community_action_reservations
         WHERE idempotency_key IN (SELECT value FROM json_each(?)) LIMIT 2000`;
const COMMUNITY_RESERVATION_BY_KEY_SQL = `SELECT * FROM rusty_community_action_reservations
         WHERE idempotency_key = ? LIMIT 1`;
const COMMUNITY_RESERVATION_INSERT_SQL = `INSERT INTO rusty_community_action_reservations
          (idempotency_key, day_utc, bucket, action_type, amount, status, created_at, updated_at, settled_at)
         SELECT ?, ?, ?, ?, 1, 'pending', ?, ?, NULL
         WHERE (
           SELECT COALESCE(SUM(amount), 0) FROM (
             SELECT amount FROM rusty_community_action_reservations
             WHERE day_utc = ? AND bucket = ? AND status = 'pending'
             UNION ALL
             SELECT amount FROM rusty_community_action_reservations
             WHERE day_utc = ? AND bucket = ? AND status = 'uncertain'
             UNION ALL
             SELECT amount FROM rusty_community_action_reservations
             WHERE day_utc = ? AND bucket = ? AND status = 'settled'
           )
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
               SELECT SUM(amount) FROM (
                 SELECT amount FROM rusty_community_action_reservations
                 WHERE day_utc = ? AND bucket = 'ordinary_comment' AND status = 'pending'
                 UNION ALL
                 SELECT amount FROM rusty_community_action_reservations
                 WHERE day_utc = ? AND bucket = 'ordinary_comment' AND status = 'uncertain'
                 UNION ALL
                 SELECT amount FROM rusty_community_action_reservations
                 WHERE day_utc = ? AND bucket = 'ordinary_comment' AND status = 'settled'
               )
             ), 0)
             + 1 <= ?
           )
         )
         RETURNING *`;
const COMMUNITY_SHARED_USAGE_AGGREGATE_SQL = `SELECT COALESCE(SUM(CASE WHEN status = 'settled' THEN actual
            WHEN status IN ('pending', 'unknown') THEN estimate ELSE 0 END), 0) AS committed
           FROM rusty_usage_reservations, json_each(chain_json)
           WHERE day_utc = ? AND json_each.value = 'commentReplyAttempts'`;
const COMMUNITY_BUDGET_SNAPSHOT_SQL = `WITH follow_candidates AS (
           SELECT 'follow' AS bucket,amount,status
           FROM rusty_community_action_reservations
           WHERE day_utc=? AND bucket='follow' AND status IN ('settled','pending','uncertain')
           LIMIT 4
         ), comment_candidates AS (
           SELECT 'ordinary_comment' AS bucket,amount,status
           FROM rusty_community_action_reservations
           WHERE day_utc=? AND bucket='ordinary_comment' AND status IN ('settled','pending','uncertain')
           LIMIT 51
         ), active_reservations AS (
           SELECT * FROM follow_candidates
           UNION ALL
           SELECT * FROM comment_candidates
         )
         SELECT bucket,COUNT(*) AS candidate_count,
           COALESCE(SUM(CASE WHEN status='settled' THEN amount ELSE 0 END),0) AS used,
           COALESCE(SUM(CASE WHEN status='pending' THEN amount ELSE 0 END),0) AS pending,
           COALESCE(SUM(CASE WHEN status='uncertain' THEN amount ELSE 0 END),0) AS uncertain
         FROM active_reservations GROUP BY bucket`;
const COMMUNITY_MARK_UNCERTAIN_SQL = `UPDATE rusty_community_action_reservations SET status = 'uncertain', updated_at = ?
         WHERE idempotency_key = ? AND status = 'pending'`;
const COMMUNITY_RECONCILIATION_UPDATE_SQL = `UPDATE rusty_community_action_reservations
         SET status = CASE
           WHEN idempotency_key IN (SELECT value FROM json_each(?)) THEN 'uncertain'
           WHEN idempotency_key IN (SELECT value FROM json_each(?)) THEN 'settled'
           ELSE status END,
           updated_at = ?,
           settled_at = CASE
             WHEN idempotency_key IN (SELECT value FROM json_each(?)) THEN ?
             ELSE settled_at END
         WHERE
           (idempotency_key IN (SELECT value FROM json_each(?)) AND status = 'pending')
           OR
           (idempotency_key IN (SELECT value FROM json_each(?)) AND status IN ('pending', 'uncertain'))`;
const COMMUNITY_SETTLE_SQL = `UPDATE rusty_community_action_reservations
         SET status = 'settled', updated_at = ?, settled_at = ?
         WHERE idempotency_key = ? AND status IN ('pending', 'uncertain')`;
const COMMUNITY_RELEASE_SQL = `UPDATE rusty_community_action_reservations SET status = 'released', updated_at = ?
         WHERE idempotency_key = ? AND status IN ('pending', 'uncertain')`;
const validTimestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
  new Date(Date.parse(value)).toISOString() === value;
const validKeyArrayJson = value => {
  if (typeof value !== 'string') return false;
  try {
    const keys = JSON.parse(value);
    return Array.isArray(keys) && keys.length <= 1_000 &&
      keys.every(key => typeof key === 'string' && key.length > 0) &&
      new Set(keys).size === keys.length;
  } catch { return false; }
};

const validUtcDay = value => typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
  Number.isFinite(Date.parse(`${value}T00:00:00.000Z`)) &&
  new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

export function createD1CommunityActionBudgetQueryCatalogueEntries() {
  return [
    {
      id: 'community-reservation-window-read',
      sql: COMMUNITY_RESERVATION_WINDOW_SQL,
      validateBindings: values => values.length === 3 && validUtcDay(values[0]) &&
        Object.prototype.hasOwnProperty.call(COMMUNITY_ACTION_LIMITS, values[1]) &&
        values[2] === COMMUNITY_ACTION_LIMITS[values[1]] + 1
    },
    {
      id: 'community-reservation-by-key-read',
      sql: COMMUNITY_RESERVATION_BY_KEY_SQL,
      validateBindings: values => values.length === 1 && typeof values[0] === 'string' &&
        values[0].length > 0 && values[0].length <= 256
    },
    {
      id: 'community-reservation-insert',
      sql: COMMUNITY_RESERVATION_INSERT_SQL,
      validateBindings: values => values.length === 20 &&
        typeof values[0] === 'string' && values[0].trim().length > 0 && values[0].length <= 200 &&
        validUtcDay(values[1]) &&
        Object.prototype.hasOwnProperty.call(COMMUNITY_ACTION_LIMITS, values[2]) &&
        ((values[2] === 'follow' && values[3] === 'follow-agent') ||
          (values[2] === 'ordinary_comment' && values[3] === 'thread-participation')) &&
        validTimestamp(values[4]) && values[4] === values[5] &&
        values[1] === values[6] && values[2] === values[7] &&
        values[1] === values[8] && values[2] === values[9] &&
        values[1] === values[10] && values[2] === values[11] &&
        values[12] === COMMUNITY_ACTION_LIMITS[values[2]] &&
        values[13] === values[0] && values[14] === values[2] &&
        values.slice(15, 19).every(value => value === values[1]) &&
        values[19] === COMMUNITY_ACTION_LIMITS[values[2]]
    },
    {
      id: 'community-shared-usage-aggregate-read',
      sql: COMMUNITY_SHARED_USAGE_AGGREGATE_SQL,
      validateBindings: values => values.length === 1 && validUtcDay(values[0])
    },
    {
      id: 'community-reconciliation-read',
      sql: COMMUNITY_RECONCILIATION_READ_SQL,
      validateBindings: values => {
        if (values.length !== 1 || typeof values[0] !== 'string') return false;
        try {
          const keys = JSON.parse(values[0]);
          return Array.isArray(keys) && keys.length > 0 && keys.length <= 2_000 &&
            keys.every(key => typeof key === 'string' && key.length > 0);
        } catch { return false; }
      }
    },
    {
      id: 'community-budget-snapshot-read',
      sql: COMMUNITY_BUDGET_SNAPSHOT_SQL,
      validateBindings: values => values.length === 2 &&
        validUtcDay(values[0]) && values[0] === values[1]
    },
    {
      id: 'daily-usage-reservation-window-read',
      sql: DAILY_USAGE_RESERVATION_WINDOW_SQL,
      validateBindings: values => values.length === 1 && validUtcDay(values[0])
    },
    {
      id: 'community-mark-uncertain',
      sql: COMMUNITY_MARK_UNCERTAIN_SQL,
      validateBindings: values => values.length === 2 && validTimestamp(values[0]) &&
        typeof values[1] === 'string' && values[1].length > 0
    },
    {
      id: 'community-reconciliation-update',
      sql: COMMUNITY_RECONCILIATION_UPDATE_SQL,
      validateBindings: values => values.length === 7 &&
        validKeyArrayJson(values[0]) && validKeyArrayJson(values[1]) &&
        validTimestamp(values[2]) && validKeyArrayJson(values[3]) &&
        validTimestamp(values[4]) && validKeyArrayJson(values[5]) &&
        validKeyArrayJson(values[6])
    },
    {
      id: 'community-settle',
      sql: COMMUNITY_SETTLE_SQL,
      validateBindings: values => values.length === 3 && validTimestamp(values[0]) &&
        values[0] === values[1] && typeof values[2] === 'string' && values[2].length > 0
    },
    {
      id: 'community-release',
      sql: COMMUNITY_RELEASE_SQL,
      validateBindings: values => values.length === 2 && validTimestamp(values[0]) &&
        typeof values[1] === 'string' && values[1].length > 0
    }
  ];
}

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

function normaliseReservationKeys(values, field) {
  if (!Array.isArray(values)) throw new TypeError(`${field} must be an array`);
  const keys = values.map(value => {
    if (typeof value !== 'string' || !value.trim()) {
      throw new TypeError(`${field} entries must be non-empty strings`);
    }
    return value.trim();
  });
  const unique = [...new Set(keys)];
  if (unique.length > 1_000) throw new RangeError(`${field} is limited to 1000 reservations`);
  return unique;
}

export function createD1CommunityActionBudgetRepository(db) {
  assertDatabase(db);
  const localQueryCatalogue = createD1QueryCatalogue(
    createD1CommunityActionBudgetQueryCatalogueEntries(), { requireCostBounds: true }
  );
  const prepareAdmitted = (queryId, ...values) => {
    if (typeof db.prepareAdmitted === 'function') return db.prepareAdmitted(queryId, ...values);
    const sql = localQueryCatalogue.admit(queryId, values);
    return db.prepare(sql).bind(...values);
  };
  const maxDailyUsageReservationAttempts = 1000;
  const maxUsageReservationChainDepth = 3;
  let verifiedUsageReservationDay = null;
  let usageReservationWindowPromiseDay = null;
  let usageReservationWindowPromise = null;
  const verifiedCommunityReservationWindows = new Set();
  const communityReservationWindowPromises = new Map();
  async function assertCommunityReservationWindow(dayUtc, bucket) {
    const key = `${dayUtc}:${bucket}`;
    if (verifiedCommunityReservationWindows.has(key)) return;
    if (communityReservationWindowPromises.has(key)) return communityReservationWindowPromises.get(key);
    const validation = (async () => {
      const dailyLimit = COMMUNITY_ACTION_LIMITS[bucket];
      const candidates = await prepareAdmitted(
        'community-reservation-window-read', dayUtc, bucket, dailyLimit + 1
      ).all();
      if ((candidates.results ?? []).length > dailyLimit) {
        throw new Error(`community-action-${bucket}-history-overflow`);
      }
    })();
    communityReservationWindowPromises.set(key, validation);
    try {
      await validation;
      verifiedCommunityReservationWindows.add(key);
    } finally {
      if (communityReservationWindowPromises.get(key) === validation) {
        communityReservationWindowPromises.delete(key);
      }
    }
  }
  async function assertDailyUsageReservationWindow(dayUtc) {
    if (verifiedUsageReservationDay === dayUtc) return;
    if (usageReservationWindowPromise && usageReservationWindowPromiseDay === dayUtc) {
      return usageReservationWindowPromise;
    }
    const validation = (async () => {
      const candidates = await prepareAdmitted('daily-usage-reservation-window-read', dayUtc).all();
      const rows = candidates.results ?? [];
      if (rows.length > maxDailyUsageReservationAttempts) {
        throw new Error('daily-usage-reservation-history-overflow');
      }
      for (const candidate of rows) {
        if (typeof candidate.chain_json_prefix !== 'string' || candidate.chain_json_prefix.length > 512) {
          throw new Error('usage-reservation-chain-size-exceeded');
        }
        let chain;
        try { chain = JSON.parse(candidate.chain_json_prefix); } catch {
          throw new Error('usage-reservation-chain-invalid');
        }
        if (!Array.isArray(chain) || chain.length > maxUsageReservationChainDepth ||
            chain.some(item => typeof item !== 'string' || !item)) {
          throw new Error('usage-reservation-chain-depth-exceeded');
        }
      }
    })();
    usageReservationWindowPromiseDay = dayUtc;
    usageReservationWindowPromise = validation;
    try {
      await validation;
      verifiedUsageReservationDay = dayUtc;
    } finally {
      if (usageReservationWindowPromise === validation) {
        usageReservationWindowPromiseDay = null;
        usageReservationWindowPromise = null;
      }
    }
  }

  async function getByKey(key) {
    const result = await prepareAdmitted('community-reservation-by-key-read', key).all();
    if (!Array.isArray(result?.results)) throw new Error('d1-bounded-first-result-unavailable');
    return decode(result.results[0] ?? null);
  }

  return Object.freeze({
    getCommunityActionReservation(idempotencyKey) { return getByKey(idempotencyKey); },
    async listCommunityActionReservations(dayUtc) {
      if (!validUtcDay(dayUtc)) throw new TypeError('dayUtc must be a valid UTC date');
      const bucketByKey = new Map();
      const maxTotal = Object.values(COMMUNITY_ACTION_LIMITS).reduce((sum, limit) => sum + limit, 0);
      for (const bucket of Object.keys(COMMUNITY_ACTION_LIMITS)) {
        const dailyLimit = COMMUNITY_ACTION_LIMITS[bucket];
        const result = await prepareAdmitted(
          'community-reservation-window-read', dayUtc, bucket, dailyLimit + 1
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('d1-bounded-first-result-unavailable');
        const candidates = result.results;
        if (candidates.length > dailyLimit) {
          throw new Error(`community-action-${bucket}-history-overflow`);
        }
        for (const candidate of candidates) {
          const key = candidate?.idempotency_key;
          if (typeof key !== 'string' || !key || key.length > 256 || bucketByKey.has(key)) {
            throw new Error('community-reservation-window-key-invalid');
          }
          bucketByKey.set(key, bucket);
        }
      }
      const keys = [...bucketByKey.keys()];
      if (keys.length > maxTotal) throw new Error('community-reservation-window-overflow');
      if (!keys.length) return [];
      const result = await prepareAdmitted(
        'community-reconciliation-read', JSON.stringify(keys)
      ).all();
      if (!Array.isArray(result?.results) || result.results.length !== keys.length) {
        throw new Error('community-reservation-window-readback-incomplete');
      }
      const byKey = new Map();
      for (const row of result.results) {
        const expectedBucket = bucketByKey.get(row?.idempotency_key);
        const expectedActionType = expectedBucket === 'follow' ? 'follow-agent'
          : expectedBucket === 'ordinary_comment' ? 'thread-participation' : null;
        if (typeof row?.idempotency_key !== 'string' || expectedBucket === undefined ||
            byKey.has(row.idempotency_key) || row.day_utc !== dayUtc ||
            row.bucket !== expectedBucket || row.action_type !== expectedActionType ||
            !['settled', 'pending', 'uncertain'].includes(row.status) ||
            Number(row.amount) !== 1 ||
            !validTimestamp(row.created_at) || !validTimestamp(row.updated_at) ||
            (row.status === 'settled'
              ? !validTimestamp(row.settled_at)
              : row.settled_at !== null && row.settled_at !== undefined)) {
          throw new Error('community-reservation-window-record-invalid');
        }
        byKey.set(row.idempotency_key, row);
      }
      return keys.map(key => {
        const row = byKey.get(key);
        if (!row) throw new Error('community-reservation-window-record-missing');
        return decode(row);
      });
    },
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
      // The shared comment admission SQL expands every same-day usage chain.
      // Check the indexed MAX+1 window first; the monotonic reservation counter
      // prevents this day from growing beyond 1,000 after a successful check.
      await assertCommunityReservationWindow(request.dayUtc, request.bucket);
      if (request.bucket === 'ordinary_comment') {
        await assertDailyUsageReservationWindow(request.dayUtc);
      }

      const insertResult = await prepareAdmitted(
        'community-reservation-insert',
        request.idempotencyKey, request.dayUtc, request.bucket, request.actionType,
        request.createdAt, request.createdAt,
        request.dayUtc, request.bucket, request.dayUtc, request.bucket, request.dayUtc, request.bucket,
        request.dailyLimit, request.idempotencyKey,
        request.bucket, request.dayUtc, request.dayUtc, request.dayUtc, request.dayUtc, request.dailyLimit
      ).all();
      if (!Array.isArray(insertResult?.results)) throw new Error('d1-bounded-first-result-unavailable');
      const inserted = insertResult.results[0] ?? null;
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
        const sharedUsageResult = await prepareAdmitted(
          'community-shared-usage-aggregate-read', request.dayUtc
        ).all();
        if (!Array.isArray(sharedUsageResult?.results)) throw new Error('d1-bounded-first-result-unavailable');
        const sharedUsage = sharedUsageResult.results[0] ?? null;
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
      const result = await prepareAdmitted('community-mark-uncertain', timestamp, key).run();
      const record = await getByKey(key);
      if (!record) throw new Error('community action reservation not found');
      if (record.status === 'uncertain') return record;
      if (record.status !== 'pending' || (result.meta?.changes ?? 0) !== 1) {
        throw new Error('only pending community action reservations can become uncertain');
      }
      return record;
    },

    async reconcileCommunityActionReservations({
      uncertainKeys = [], settledKeys = [], now = new Date().toISOString(), verifiedVisible = false
    } = {}) {
      const uncertain = normaliseReservationKeys(uncertainKeys, 'uncertainKeys');
      const settled = normaliseReservationKeys(settledKeys, 'settledKeys');
      const settledSet = new Set(settled);
      if (uncertain.some(key => settledSet.has(key))) {
        throw new Error('community action reservation cannot be both uncertain and settled');
      }
      if (settled.length) validateCommunityActionSettlement(verifiedVisible);
      const allKeys = [...uncertain, ...settled];
      if (!allKeys.length) return { uncertain: [], settled: [] };
      const milliseconds = Date.parse(now);
      if (!Number.isFinite(milliseconds)) throw new TypeError('now must be a valid timestamp');
      const timestamp = new Date(milliseconds).toISOString();
      const uncertainJson = JSON.stringify(uncertain);
      const settledJson = JSON.stringify(settled);
      await prepareAdmitted(
        'community-reconciliation-update',
        uncertainJson, settledJson, timestamp, settledJson, timestamp, uncertainJson, settledJson
      ).run();
      const result = await prepareAdmitted(
        'community-reconciliation-read', JSON.stringify(allKeys)
      ).all();
      const rows = result?.results ?? [];
      const byKey = new Map(rows.map(row => [row.idempotency_key, decode(row)]));
      const uncertainRecords = uncertain.map(key => {
        const record = byKey.get(key);
        if (!record) throw new Error('community action reservation not found');
        if (record.status !== 'uncertain') {
          throw new Error('only pending community action reservations can become uncertain');
        }
        return record;
      });
      const settledRecords = settled.map(key => {
        const record = byKey.get(key);
        if (!record) throw new Error('community action reservation not found');
        if (record.status !== 'settled') throw new Error('community action reservation is not open');
        return record;
      });
      return { uncertain: uncertainRecords, settled: settledRecords };
    },

    async settleCommunityAction(idempotencyKey, { now = new Date().toISOString(), verifiedVisible } = {}) {
      validateCommunityActionSettlement(verifiedVisible);
      const key = String(idempotencyKey ?? '').trim();
      if (!key) throw new TypeError('idempotencyKey is required');
      const timestamp = new Date(Date.parse(now)).toISOString();
      await prepareAdmitted('community-settle', timestamp, timestamp, key).run();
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
      await prepareAdmitted('community-release', timestamp, key).run();
      const record = await getByKey(key);
      if (!record) throw new Error('community action reservation not found');
      if (record.status !== 'released') throw new Error('community action reservation is not open');
      return record;
    },

    // Keep day, bucket and active status explicit so the existing composite index bounds each branch.
    async getCommunityActionBudgetSnapshot(now = new Date().toISOString()) {
      const milliseconds = Date.parse(now);
      if (!Number.isFinite(milliseconds)) throw new TypeError('now must be a valid timestamp');
      const dayUtc = new Date(milliseconds).toISOString().slice(0, 10);
      const rows = await prepareAdmitted(
        'community-budget-snapshot-read', dayUtc, dayUtc
      ).all();
      const buckets = {};
      for (const bucket of Object.keys(COMMUNITY_ACTION_LIMITS)) {
        const row = (rows.results ?? []).find(item => item.bucket === bucket) ?? {};
        if (Number(row.candidate_count ?? 0) > COMMUNITY_ACTION_LIMITS[bucket]) {
          throw new Error(`community-action-${bucket}-history-overflow`);
        }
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
