const COMMENT_KINDS = new Set(['comment', 'reply', 'thread']);
const ACTION_KINDS = new Set([...COMMENT_KINDS, 'post']);
const MAX_MANIFESTS = 100;
const PUBLIC_ACTION_MIN_SPACING_MS = 21_000;

function validDay(value) {
  if (typeof value !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

function isoTime(value, field) {
  const time = Date.parse(value ?? '');
  if (!Number.isFinite(time) || new Date(time).toISOString() !== value) {
    throw new Error(`invalid-${field}`);
  }
  return time;
}

function requiredString(value, field, max = 256) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max || value.trim() !== value) {
    throw new Error(`invalid-${field}`);
  }
  return value;
}

function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}

function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}

function validateManifest(manifest, dayUtc) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('invalid-action-manifest');
  }
  const actionId = requiredString(manifest.actionId, 'action-id', 128);
  const profile = requiredString(manifest.profile, 'profile', 1);
  if (!['a', 'b'].includes(profile)) throw new Error('invalid-profile');
  const kind = requiredString(manifest.kind, 'action-kind', 16);
  if (!ACTION_KINDS.has(kind)) throw new Error('invalid-action-kind');
  const targetId = requiredString(manifest.targetId, 'target-id', 256);
  if (typeof manifest.contentHash !== 'string' || !/^[a-f0-9]{64}$/u.test(manifest.contentHash)) {
    throw new Error('invalid-content-hash');
  }
  const expiresAtMs = isoTime(manifest.expiresAt, 'expires-at');
  if (typeof manifest.payloadJson !== 'string' || manifest.payloadJson.length > 16_384) {
    throw new Error('invalid-payload');
  }
  let payload;
  try { payload = JSON.parse(manifest.payloadJson); } catch { throw new Error('invalid-payload-json'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('invalid-payload-shape');
  }
  return {
    actionId, profile, kind, targetId, contentHash: manifest.contentHash,
    expiresAt: manifest.expiresAt, expiresAtMs, payloadJson: manifest.payloadJson, dayUtc
  };
}

/**
 * Synchronous SQLite state machine. Production Durable Object construction
 * always supplies a rejecting budget verifier. Tests may inject a verifier to
 * exercise the state transitions without provisioning a Cloudflare namespace.
 */
export class RustyActivityControlStateMachine {
  constructor(storage, {
    verifyBudgetGrant = () => false,
    tokenFactory = () => crypto.randomUUID()
  } = {}) {
    if (!storage?.sql || typeof storage.sql.exec !== 'function' ||
        typeof storage.transactionSync !== 'function') {
      throw new Error('sqlite-durable-object-storage-required');
    }
    this.storage = storage;
    this.sql = storage.sql;
    this.verifyBudgetGrant = verifyBudgetGrant;
    this.tokenFactory = tokenFactory;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS rusty_activity_day (
        singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
        day_utc TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        seeded_at TEXT NOT NULL
      )
    `);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS rusty_activity_actions (
        action_id TEXT PRIMARY KEY,
        day_utc TEXT NOT NULL,
        profile TEXT NOT NULL CHECK(profile IN ('a','b')),
        kind TEXT NOT NULL CHECK(kind IN ('comment','reply','thread','post')),
        target_id TEXT NOT NULL,
        content_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('prepared','started','verified','quarantined')),
        claim_token TEXT,
        heartbeat_id TEXT,
        started_at TEXT,
        outcome_ref TEXT,
        verified_badge INTEGER NOT NULL DEFAULT 0
      )
    `);
    this.sql.exec(`
      CREATE INDEX IF NOT EXISTS idx_rusty_activity_day_kind_status
        ON rusty_activity_actions(day_utc, kind, status)
    `);
    this.sql.exec(`
      CREATE INDEX IF NOT EXISTS idx_rusty_activity_heartbeat_kind_status
        ON rusty_activity_actions(day_utc, heartbeat_id, kind, status)
    `);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS rusty_activity_pacing (
        singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
        last_started_at TEXT NOT NULL
      )
    `);
  }

  seedDay({ dayUtc, fingerprint, seededAt, manifests, lastPublicActionAt = null, budgetGrant }) {
    if (!validDay(dayUtc)) throw new Error('invalid-day-utc');
    isoTime(seededAt, 'seeded-at');
    if (typeof fingerprint !== 'string' || !/^[a-f0-9]{64}$/u.test(fingerprint)) {
      throw new Error('invalid-seed-fingerprint');
    }
    if (!Array.isArray(manifests) || manifests.length > MAX_MANIFESTS) {
      throw new Error('invalid-manifest-batch');
    }
    // The production class's verifier always rejects. No environment flag,
    // request parameter or test mode can open this gate.
    if (this.verifyBudgetGrant(budgetGrant) !== true) {
      throw new Error('account-wide-durable-object-budget-unverified');
    }
    if (lastPublicActionAt !== null) {
      const lastActionMs = isoTime(lastPublicActionAt, 'last-public-action-at');
      if (lastActionMs > Date.parse(seededAt)) throw new Error('invalid-last-public-action-at');
    }
    const validated = manifests.map(item => validateManifest(item, dayUtc));
    const ids = new Set(validated.map(item => item.actionId));
    if (ids.size !== validated.length) throw new Error('duplicate-action-id');
    return this.storage.transactionSync(() => {
      const current = one(this.sql,
        'SELECT day_utc, fingerprint FROM rusty_activity_day WHERE singleton=1');
      if (current) {
        if (current.day_utc === dayUtc && current.fingerprint === fingerprint) {
          return { status: 'already-seeded', dayUtc, actionCount: one(this.sql,
            'SELECT COUNT(*) AS count FROM rusty_activity_actions WHERE day_utc=?', dayUtc)?.count ?? 0 };
        }
        throw new Error('conflicting-or-previous-day-seed');
      }
      this.sql.exec(
        'INSERT INTO rusty_activity_day(singleton,day_utc,fingerprint,seeded_at) VALUES(1,?,?,?)',
        dayUtc, fingerprint, seededAt
      );
      if (lastPublicActionAt !== null) {
        this.sql.exec('INSERT INTO rusty_activity_pacing(singleton,last_started_at) VALUES(1,?)', lastPublicActionAt);
      }
      for (const item of validated) {
        this.sql.exec(`
          INSERT INTO rusty_activity_actions
          (action_id,day_utc,profile,kind,target_id,content_hash,expires_at,payload_json,status)
          VALUES(?,?,?,?,?,?,?,?, 'prepared')
        `, item.actionId, item.dayUtc, item.profile, item.kind, item.targetId,
        item.contentHash, item.expiresAt, item.payloadJson);
      }
      return { status: 'seeded', dayUtc, actionCount: validated.length };
    });
  }

  claimAction({ actionId, profile, heartbeatId, now }) {
    actionId = requiredString(actionId, 'action-id', 128);
    heartbeatId = requiredString(heartbeatId, 'heartbeat-id', 128);
    if (!['a', 'b'].includes(profile)) throw new Error('invalid-profile');
    const nowMs = isoTime(now, 'now');
    return this.storage.transactionSync(() => {
      const day = one(this.sql, 'SELECT day_utc FROM rusty_activity_day WHERE singleton=1');
      if (!day || day.day_utc !== now.slice(0, 10)) throw new Error('activity-day-not-seeded');
      const action = one(this.sql,
        'SELECT * FROM rusty_activity_actions WHERE action_id=?', actionId);
      if (!action || action.status !== 'prepared') throw new Error('action-not-prepared');
      if (action.day_utc !== day.day_utc || action.profile !== profile) throw new Error('action-ownership-mismatch');
      if (Date.parse(action.expires_at) <= nowMs) throw new Error('prepared-action-expired');

      const commentAction = COMMENT_KINDS.has(action.kind);
      const countKinds = commentAction ? ['comment','reply','thread'] : ['post'];
      const placeholders = countKinds.map(() => '?').join(',');
      const daily = one(this.sql,
        `SELECT COUNT(*) AS count FROM rusty_activity_actions
         WHERE day_utc=? AND kind IN (${placeholders}) AND status IN ('started','verified','quarantined')`,
        day.day_utc, ...countKinds)?.count ?? 0;
      const dailyLimit = commentAction ? 50 : 5;
      if (daily >= dailyLimit) throw new Error(commentAction ? 'daily-comment-reply-cap-reached' : 'daily-post-cap-reached');

      if (commentAction) {
        const perHeartbeat = one(this.sql,
          `SELECT COUNT(*) AS count FROM rusty_activity_actions
           WHERE day_utc=? AND heartbeat_id=? AND kind IN ('comment','reply','thread')
             AND status IN ('started','verified','quarantined')`,
          day.day_utc, heartbeatId)?.count ?? 0;
        if (perHeartbeat >= 3) throw new Error('heartbeat-comment-reply-cap-reached');
      }

      const pacing = one(this.sql,
        'SELECT last_started_at FROM rusty_activity_pacing WHERE singleton=1');
      if (pacing && nowMs - Date.parse(pacing.last_started_at) < PUBLIC_ACTION_MIN_SPACING_MS) {
        throw new Error('shared-public-action-spacing-not-met');
      }

      const claimToken = requiredString(this.tokenFactory(), 'claim-token', 128);
      this.sql.exec(`
        UPDATE rusty_activity_actions
        SET status='started', claim_token=?, heartbeat_id=?, started_at=?
        WHERE action_id=? AND status='prepared'
      `, claimToken, heartbeatId, now, actionId);
      this.sql.exec(`
        INSERT INTO rusty_activity_pacing(singleton,last_started_at) VALUES(1,?)
        ON CONFLICT(singleton) DO UPDATE SET last_started_at=excluded.last_started_at
      `, now);
      return {
        status: 'started',
        actionId,
        profile,
        kind: action.kind,
        targetId: action.target_id,
        contentHash: action.content_hash,
        payloadJson: action.payload_json,
        claimToken
      };
    });
  }

  recordActionResult({ actionId, claimToken, outcomeRef = null, visible = false, verifiedBadge = false }) {
    actionId = requiredString(actionId, 'action-id', 128);
    claimToken = requiredString(claimToken, 'claim-token', 128);
    if (outcomeRef !== null) outcomeRef = requiredString(outcomeRef, 'outcome-ref', 256);
    if (typeof visible !== 'boolean' || typeof verifiedBadge !== 'boolean') {
      throw new Error('invalid-readback-proof');
    }
    return this.storage.transactionSync(() => {
      const action = one(this.sql, 'SELECT status,claim_token FROM rusty_activity_actions WHERE action_id=?', actionId);
      if (!action || action.claim_token !== claimToken) throw new Error('action-claim-mismatch');
      if (action.status === 'verified') return { status: 'verified', actionId, idempotent: true };
      if (action.status === 'quarantined') return { status: 'quarantined', actionId, idempotent: true };
      if (action.status !== 'started') throw new Error('action-not-started');
      const confirmed = visible === true && verifiedBadge === true && outcomeRef !== null;
      const status = confirmed ? 'verified' : 'quarantined';
      this.sql.exec(`
        UPDATE rusty_activity_actions
        SET status=?, outcome_ref=?, verified_badge=?
        WHERE action_id=? AND status='started' AND claim_token=?
      `, status, outcomeRef, verifiedBadge ? 1 : 0, actionId, claimToken);
      return { status, actionId, idempotent: false };
    });
  }

  getDayStatus() {
    const day = one(this.sql, 'SELECT day_utc FROM rusty_activity_day WHERE singleton=1');
    if (!day) return { seeded: false };
    const counts = one(this.sql, `
      SELECT
        SUM(CASE WHEN kind IN ('comment','reply','thread') AND status IN ('started','verified','quarantined') THEN 1 ELSE 0 END) AS comment_reply_reserved,
        SUM(CASE WHEN kind='post' AND status IN ('started','verified','quarantined') THEN 1 ELSE 0 END) AS posts_reserved,
        SUM(CASE WHEN status='quarantined' THEN 1 ELSE 0 END) AS quarantined
      FROM rusty_activity_actions WHERE day_utc=?
    `, day.day_utc);
    return {
      seeded: true,
      dayUtc: day.day_utc,
      commentReplyReserved: Number(counts?.comment_reply_reserved ?? 0),
      postsReserved: Number(counts?.posts_reserved ?? 0),
      quarantined: Number(counts?.quarantined ?? 0)
    };
  }
}
