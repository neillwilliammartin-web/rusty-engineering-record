import { PUBLIC_ACTION_MIN_GAP_MS, POST_COOLDOWN_MS } from '../domain/public-actions.js';
import { getProfileCommentPacingHold } from '../domain/profile-comment-pacing.js';
import { COMMUNITY_ACTION_LIMITS, validateCommunityActionReservation, validateCommunityActionRelease, validateCommunityActionSettlement } from '../domain/community-action-budget.js';

const COMMENT_KINDS = new Set(['comment', 'reply', 'thread']);
const ACTION_KINDS = new Set([...COMMENT_KINDS, 'post']);
const MAX_MANIFESTS = 100;
const MAX_COMMUNITY_RESERVATION_SEED = COMMUNITY_ACTION_LIMITS.ordinary_comment + COMMUNITY_ACTION_LIMITS.follow;
const D1_SNAPSHOT_IMPORT_SECTIONS = Object.freeze([
  'runtimeRecords', 'usageReservations', 'communityActionReservations', 'researchRecords',
  'researchSchedules', 'learningRecords', 'researchScanCursors', 'researchHistoryGenerations'
]);
const RUSTY_PUBLIC_PROFILE_URL = 'https://www.moltbook.com/u/rustybollocks';
const PUBLIC_PROFILE_READBACK_SOURCES = new Set([
  'anonymous-rendered-public-profile-posts-tab-and-api',
  'rendered-public-profile-posts-tab-and-api'
]);

const AI_BUCKET_PARENTS = Object.freeze({
  aiCommunityComments: 'aiCommunityWriting',
  aiCommunityCommentRepairs: 'aiCommunityWriting',
  aiConversationReturns: 'aiCommunityWriting',
  aiInitialDiscussionComments: 'aiCommunityWriting'
});
const AI_BUCKET_CHILDREN = Object.freeze({
  aiCommunityWriting: Object.freeze(Object.keys(AI_BUCKET_PARENTS))
});

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const timestamp = Date.parse(value + 'T00:00:00.000Z');
  if (!Number.isFinite(timestamp)) return false;
  try {
    return new Date(timestamp).toISOString().slice(0, 10) === value;
  } catch {
    return false;
  }
}

function isoTime(value, field) {
  const time = Date.parse(value ?? '');
  if (!Number.isFinite(time) || new Date(time).toISOString() !== value) {
    throw new Error('invalid-' + field);
  }
  return time;
}

function validateSnapshotImport(snapshotImport, { dayUtc, fingerprint, seededAt, seededAtMs, dailyCounts }) {
  if (snapshotImport == null) return null;
  if (!snapshotImport || typeof snapshotImport !== 'object' || Array.isArray(snapshotImport)) {
    throw new Error('invalid-snapshot-import-ack');
  }
  const allowedKeys = ['snapshotAt', 'fingerprint', 'sectionCounts', 'sourceRowCount', 'publicPostCountReadback', 'd1SubmittedPostAttempts'];
  if (Object.keys(snapshotImport).sort().join('|') !== allowedKeys.sort().join('|')) {
    throw new Error('invalid-snapshot-import-ack-fields');
  }
  if (snapshotImport.fingerprint !== fingerprint) {
    throw new Error('snapshot-import-fingerprint-mismatch');
  }
  const snapshotAtMs = isoTime(snapshotImport.snapshotAt, 'snapshot-import-at');
  if (snapshotImport.snapshotAt.slice(0, 10) !== dayUtc || snapshotAtMs > seededAtMs) {
    throw new Error('snapshot-import-time-invalid');
  }

  const rawCounts = snapshotImport.sectionCounts;
  if (!rawCounts || typeof rawCounts !== 'object' || Array.isArray(rawCounts) ||
      Object.keys(rawCounts).sort().join('|') !== [...D1_SNAPSHOT_IMPORT_SECTIONS].sort().join('|')) {
    throw new Error('snapshot-import-section-counts-incomplete');
  }
  const sectionCounts = Object.fromEntries(D1_SNAPSHOT_IMPORT_SECTIONS.map(section => {
    const count = rawCounts[section];
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error('snapshot-import-section-count-invalid');
    }
    return [section, count];
  }));
  const sourceRowCount = Object.values(sectionCounts).reduce((sum, count) => sum + count, 0);
  if (!Number.isSafeInteger(snapshotImport.sourceRowCount) ||
      snapshotImport.sourceRowCount !== sourceRowCount) {
    throw new Error('snapshot-import-row-count-mismatch');
  }

  const readback = snapshotImport.publicPostCountReadback;
  if (!readback || typeof readback !== 'object' || Array.isArray(readback) ||
      Object.keys(readback).sort().join('|') !== [
        'source', 'profileUrl', 'profileReadbackSource', 'dayUtc', 'observedAt', 'count', 'postIds'
      ].sort().join('|') ||
      readback.source !== 'moltbook-public-profile-feed' ||
      readback.profileUrl !== RUSTY_PUBLIC_PROFILE_URL ||
      !PUBLIC_PROFILE_READBACK_SOURCES.has(readback.profileReadbackSource) ||
      readback.dayUtc !== dayUtc ||
      dailyCounts?.postCountReadbackVerified !== true ||
      !Number.isSafeInteger(readback.count) || readback.count < 0 || readback.count > 5 ||
      readback.count > Number(dailyCounts.postsCommitted) ||
      !Array.isArray(readback.postIds) || readback.postIds.length !== readback.count) {
    throw new Error('snapshot-import-public-post-readback-invalid');
  }
  const attempts = snapshotImport.d1SubmittedPostAttempts;
  if (!attempts || typeof attempts !== 'object' || Array.isArray(attempts) ||
      Object.keys(attempts).sort().join('|') !== [
        'status', 'count', 'persistedCount', 'submissionMarkerCount', 'source'
      ].sort().join('|') ||
      !['available', 'derived-from-submission-markers', 'unavailable'].includes(attempts.status) ||
      !Number.isSafeInteger(attempts.count) || attempts.count < 0 || attempts.count > 5 ||
      (attempts.persistedCount !== null &&
        (!Number.isSafeInteger(attempts.persistedCount) || attempts.persistedCount < 0 || attempts.persistedCount > 5)) ||
      !Number.isSafeInteger(attempts.submissionMarkerCount) ||
      attempts.submissionMarkerCount < 0 || attempts.submissionMarkerCount > 5 ||
      attempts.source !== 'd1-started-public-submission-markers' ||
      attempts.count !== Math.max(attempts.persistedCount ?? 0, attempts.submissionMarkerCount) ||
      (attempts.status === 'available' && attempts.persistedCount === null) ||
      (attempts.status === 'derived-from-submission-markers' &&
        (attempts.persistedCount !== null || attempts.submissionMarkerCount === 0)) ||
      (attempts.status === 'unavailable' &&
        (attempts.persistedCount !== null || attempts.submissionMarkerCount !== 0)) ||
      Number(dailyCounts.postsCommitted) !== Math.max(readback.count, attempts.count)) {
    throw new Error('snapshot-import-post-attempt-lower-bound-invalid');
  }
  const observedAtMs = isoTime(readback.observedAt, 'snapshot-import-public-readback-at');
  if (readback.observedAt.slice(0, 10) !== dayUtc ||
      observedAtMs < snapshotAtMs || observedAtMs > seededAtMs) {
    throw new Error('snapshot-import-public-post-readback-time-invalid');
  }
  const postIds = [...readback.postIds];
  if (postIds.some(id => typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/u.test(id)) ||
      new Set(postIds).size !== postIds.length ||
      postIds.slice().sort().some((id, index) => id !== postIds[index])) {
    throw new Error('snapshot-import-public-post-readback-ids-invalid');
  }

  const canonicalReadback = {
    source: readback.source,
    profileUrl: readback.profileUrl,
    profileReadbackSource: readback.profileReadbackSource,
    dayUtc: readback.dayUtc,
    observedAt: readback.observedAt,
    count: readback.count,
    postIds
  };
  const canonicalAttempts = {
    status: attempts.status,
    count: attempts.count,
    persistedCount: attempts.persistedCount,
    submissionMarkerCount: attempts.submissionMarkerCount,
    source: attempts.source
  };
  return Object.freeze({
    snapshotAt: snapshotImport.snapshotAt,
    fingerprint,
    sectionCountsJson: JSON.stringify(sectionCounts),
    sourceRowCount,
    publicPostCountReadbackJson: JSON.stringify(canonicalReadback),
    d1SubmittedPostAttemptsJson: JSON.stringify(canonicalAttempts),
    acknowledgedAt: seededAt
  });
}

function requiredString(value, field, max = 256) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max || value.trim() !== value) {
    throw new Error('invalid-' + field);
  }
  return value;
}

function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}

function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}

function containsSensitiveField(value) {
  if (Array.isArray(value)) return value.some(containsSensitiveField);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, child]) =>
    /(?:api[_-]?key|token|secret|authorization|password|credential)/iu.test(key) ||
    containsSensitiveField(child));
}

function sameJsonValue(a, b) {
  if (typeof a === 'number' && !Number.isFinite(a)) a = null;
  if (typeof b === 'number' && !Number.isFinite(b)) b = null;
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  const array = Array.isArray(a);
  if (array !== Array.isArray(b)) return false;
  if (array) {
    if (a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      if (!sameJsonValue(a[index], b[index])) return false;
    }
    return true;
  }
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !sameJsonValue(a[key], b[key])) return false;
  }
  return true;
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
  if (kind === 'post' && profile !== 'a') throw new Error('profile-post-ownership-mismatch');
  const targetId = COMMENT_KINDS.has(kind)
    ? requiredString(manifest.targetId, 'target-id', 256)
    : (manifest.targetId == null ? null : requiredString(manifest.targetId, 'target-id', 256));
  if (typeof manifest.contentHash !== 'string' || !/^[a-f0-9]{64}$/u.test(manifest.contentHash)) {
    throw new Error('invalid-content-hash');
  }
  const expiresAtMs = isoTime(manifest.expiresAt, 'expires-at');
  const dayStart = Date.parse(dayUtc + 'T00:00:00.000Z');
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  if (expiresAtMs <= dayStart || expiresAtMs > dayEnd) throw new Error('manifest-expiry-outside-utc-day');
  if (typeof manifest.payloadJson !== 'string' || manifest.payloadJson.length > 16_384) {
    throw new Error('invalid-payload');
  }
  let payload;
  try { payload = JSON.parse(manifest.payloadJson); } catch { throw new Error('invalid-payload-json'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('invalid-payload-shape');
  }
  if (containsSensitiveField(payload)) throw new Error('sensitive-field-in-manifest');
  return {
    actionId,
    profile,
    kind,
    targetId,
    contentHash: manifest.contentHash,
    expiresAt: manifest.expiresAt,
    expiresAtMs,
    payloadJson: manifest.payloadJson,
    dayUtc
  };
}

function validateHeartbeatCounts(heartbeatCounts) {
  if (!Array.isArray(heartbeatCounts) || heartbeatCounts.length > 48) {
    throw new Error('invalid-heartbeat-counts');
  }
  const seen = new Set();
  return heartbeatCounts.map(item => {
    const heartbeatId = requiredString(item?.heartbeatId, 'heartbeat-id', 128);
    const commentReplyCount = item?.commentReplyCount;
    if (!Number.isSafeInteger(commentReplyCount) || commentReplyCount < 0 || commentReplyCount > 3) {
      throw new Error('invalid-heartbeat-comment-count');
    }
    if (seen.has(heartbeatId)) throw new Error('duplicate-heartbeat-count');
    seen.add(heartbeatId);
    return { heartbeatId, commentReplyCount };
  }).sort((a, b) => a.heartbeatId.localeCompare(b.heartbeatId));
}

function validateSeedCommunityReservations(reservations, dayUtc, seededAtMs) {
  if (!Array.isArray(reservations) || reservations.length > MAX_COMMUNITY_RESERVATION_SEED) {
    throw new Error('invalid-community-reservation-seed');
  }
  const seen = new Set();
  const validated = reservations.map(item => {
    if (!item || item.status !== 'settled' || item.settledAt == null || item.amount !== 1) {
      throw new Error('invalid-community-reservation-seed-record');
    }
    const request = validateCommunityActionReservation({
      idempotencyKey: item?.idempotencyKey,
      actionType: item?.actionType,
      now: item?.createdAt
    });
    const updatedAtMs = isoTime(item?.updatedAt, 'community-reservation-seed-updated-at');
    const settledAtMs = isoTime(item?.settledAt, 'community-reservation-seed-settled-at');
    const marker = `:community:${dayUtc}:`;
    const markerIndex = request.idempotencyKey.lastIndexOf(marker);
    const attemptKey = markerIndex >= 0
      ? request.idempotencyKey.slice(markerIndex + marker.length) : '';
    if (seen.has(request.idempotencyKey) || markerIndex < 1 || !attemptKey ||
        attemptKey.length > 128 || request.dayUtc !== dayUtc || item?.dayUtc !== dayUtc ||
        item?.bucket !== request.bucket || item?.amount !== 1 || item?.status !== 'settled' ||
        updatedAtMs < Date.parse(request.createdAt) || settledAtMs < updatedAtMs ||
        settledAtMs > seededAtMs) {
      throw new Error('invalid-community-reservation-seed-record');
    }
    seen.add(request.idempotencyKey);
    return {
      idempotencyKey: request.idempotencyKey,
      dayUtc,
      bucket: request.bucket,
      actionType: request.actionType,
      amount: 1,
      status: 'settled',
      createdAt: request.createdAt,
      updatedAt: new Date(updatedAtMs).toISOString(),
      settledAt: new Date(settledAtMs).toISOString()
    };
  }).sort((a, b) => a.idempotencyKey.localeCompare(b.idempotencyKey));
  const joined = validated.filter(item => item.bucket === 'ordinary_comment').length;
  const follows = validated.filter(item => item.bucket === 'follow').length;
  return { reservations: validated, joined, follows };
}

function sameCommunityReservationSeed(existing, validated) {
  if (existing.length !== validated.length) return false;
  return validated.every((item, index) => {
    const row = existing[index];
    return row.idempotency_key === item.idempotencyKey &&
      row.day_utc === item.dayUtc &&
      row.bucket === item.bucket &&
      row.action_type === item.actionType &&
      Number(row.amount) === item.amount &&
      row.status === item.status &&
      row.created_at === item.createdAt &&
      row.updated_at === item.updatedAt &&
      row.settled_at === item.settledAt;
  });
}

function sameManifestBatch(existingActions, validated) {
  if (existingActions.length !== validated.length) return false;
  return validated.every(item => {
    const existing = existingActions.find(row => row.action_id === item.actionId);
    return Boolean(existing &&
      existing.day_utc === item.dayUtc &&
      existing.profile === item.profile &&
      existing.kind === item.kind &&
      existing.target_id === item.targetId &&
      existing.content_hash === item.contentHash &&
      existing.expires_at === item.expiresAt &&
      existing.payload_json === item.payloadJson);
  });
}

/**
 * Synchronous SQLite state machine. Production Durable Object construction
 * always supplies a rejecting budget verifier. Tests may inject a verifier to
 * exercise state transitions without provisioning a Cloudflare namespace.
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
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_day (singleton INTEGER PRIMARY KEY CHECK(singleton=1), day_utc TEXT NOT NULL, fingerprint TEXT NOT NULL, seeded_at TEXT NOT NULL, comment_reply_seeded INTEGER NOT NULL, joined_comment_seeded INTEGER NOT NULL DEFAULT 0, posts_seeded INTEGER NOT NULL, follow_seeded INTEGER NOT NULL DEFAULT 0, seed_last_public_action_at TEXT, last_post_attempt_at TEXT, seed_last_post_attempt_at TEXT, budget_grant_id TEXT NOT NULL, budget_grant_expires_at TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_snapshot_import_ack (singleton INTEGER PRIMARY KEY CHECK(singleton=1), day_utc TEXT NOT NULL, snapshot_at TEXT NOT NULL, fingerprint TEXT NOT NULL, section_counts_json TEXT NOT NULL, source_row_count INTEGER NOT NULL, public_post_count_readback_json TEXT NOT NULL, d1_submitted_post_attempts_json TEXT NOT NULL, acknowledged_at TEXT NOT NULL)");
    this.sql.exec("CREATE TRIGGER IF NOT EXISTS rusty_activity_snapshot_import_ack_immutable_update BEFORE UPDATE ON rusty_activity_snapshot_import_ack BEGIN SELECT RAISE(ABORT, 'snapshot-import-ack-immutable'); END");
    this.sql.exec("CREATE TRIGGER IF NOT EXISTS rusty_activity_snapshot_import_ack_immutable_delete BEFORE DELETE ON rusty_activity_snapshot_import_ack BEGIN SELECT RAISE(ABORT, 'snapshot-import-ack-immutable'); END");
    const dayColumns = new Set(rows(this.sql, 'PRAGMA table_info(rusty_activity_day)').map(column => column.name));
    if (!dayColumns.has('joined_comment_seeded')) this.sql.exec('ALTER TABLE rusty_activity_day ADD COLUMN joined_comment_seeded INTEGER NOT NULL DEFAULT 0');
    const refreshedDayColumns = new Set(rows(this.sql, 'PRAGMA table_info(rusty_activity_day)').map(column => column.name));
    if (!refreshedDayColumns.has('follow_seeded')) this.sql.exec('ALTER TABLE rusty_activity_day ADD COLUMN follow_seeded INTEGER NOT NULL DEFAULT 0');
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_actions (action_id TEXT PRIMARY KEY, day_utc TEXT NOT NULL, profile TEXT NOT NULL CHECK(profile IN ('a','b')), kind TEXT NOT NULL CHECK(kind IN ('comment','reply','thread','post')), target_id TEXT, content_hash TEXT NOT NULL, expires_at TEXT NOT NULL, payload_json TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('prepared','started','verified','quarantined')), claim_token TEXT, heartbeat_id TEXT, started_at TEXT, outcome_ref TEXT, verified_badge INTEGER NOT NULL DEFAULT 0, readback_json TEXT, slot_released INTEGER NOT NULL DEFAULT 0)");
    const actionColumns = new Set(rows(this.sql, 'PRAGMA table_info(rusty_activity_actions)').map(column => column.name));
    if (!actionColumns.has('slot_released')) this.sql.exec('ALTER TABLE rusty_activity_actions ADD COLUMN slot_released INTEGER NOT NULL DEFAULT 0');
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_day_kind_status ON rusty_activity_actions(day_utc, kind, status)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_heartbeat_kind_status ON rusty_activity_actions(day_utc, heartbeat_id, kind, status)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_pacing (singleton INTEGER PRIMARY KEY CHECK(singleton=1), last_started_at TEXT NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_heartbeat_counts (day_utc TEXT NOT NULL, heartbeat_id TEXT NOT NULL, comment_reply_count INTEGER NOT NULL, PRIMARY KEY(day_utc, heartbeat_id))");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_community_reservations (idempotency_key TEXT PRIMARY KEY, day_utc TEXT NOT NULL, bucket TEXT NOT NULL CHECK(bucket IN ('ordinary_comment','follow')), action_type TEXT NOT NULL CHECK(action_type IN ('thread-participation','follow-agent')), amount INTEGER NOT NULL CHECK(amount=1), status TEXT NOT NULL CHECK(status IN ('pending','started','uncertain','settled','released')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL, settled_at TEXT, job_id TEXT)");
    const communityReservationSchema = one(this.sql, "SELECT sql FROM sqlite_master WHERE type='table' AND name='rusty_activity_community_reservations'");
    if (communityReservationSchema && !communityReservationSchema.sql.includes("'started'")) {
      this.storage.transactionSync(() => {
        this.sql.exec('ALTER TABLE rusty_activity_community_reservations RENAME TO rusty_activity_community_reservations_legacy');
        this.sql.exec("CREATE TABLE rusty_activity_community_reservations (idempotency_key TEXT PRIMARY KEY, day_utc TEXT NOT NULL, bucket TEXT NOT NULL CHECK(bucket IN ('ordinary_comment','follow')), action_type TEXT NOT NULL CHECK(action_type IN ('thread-participation','follow-agent')), amount INTEGER NOT NULL CHECK(amount=1), status TEXT NOT NULL CHECK(status IN ('pending','started','uncertain','settled','released')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL, settled_at TEXT, job_id TEXT)");
        this.sql.exec('INSERT INTO rusty_activity_community_reservations SELECT idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at,job_id FROM rusty_activity_community_reservations_legacy');
        this.sql.exec('DROP TABLE rusty_activity_community_reservations_legacy');
      });
    }
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_community_day_bucket_status ON rusty_activity_community_reservations(day_utc,bucket,status)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_community_reservation_seed (idempotency_key TEXT PRIMARY KEY, day_utc TEXT NOT NULL, bucket TEXT NOT NULL CHECK(bucket IN ('ordinary_comment','follow')), action_type TEXT NOT NULL CHECK(action_type IN ('thread-participation','follow-agent')), amount INTEGER NOT NULL CHECK(amount=1), status TEXT NOT NULL CHECK(status='settled'), created_at TEXT NOT NULL, updated_at TEXT NOT NULL, settled_at TEXT NOT NULL)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_community_seed_day ON rusty_activity_community_reservation_seed(day_utc,bucket,idempotency_key)");

    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_community_pending_created ON rusty_activity_community_reservations(status,created_at,idempotency_key) WHERE status IN ('pending','started','uncertain')");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_ai_budget (day_utc TEXT PRIMARY KEY, daily_neuron_limit INTEGER NOT NULL, working_neuron_limit INTEGER NOT NULL, invocation_limit INTEGER NOT NULL, bucket_limits_json TEXT NOT NULL, quota_lock_json TEXT)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_ai_reservations (reservation_id TEXT PRIMARY KEY, day_utc TEXT NOT NULL, bucket TEXT NOT NULL, estimated_neurons INTEGER NOT NULL, actual_neurons INTEGER, purpose TEXT NOT NULL, reserved_at TEXT NOT NULL, settled_at TEXT, usage_source TEXT, status TEXT NOT NULL CHECK(status IN ('pending','settled')))");
    const aiReservationColumns = rows(this.sql, 'PRAGMA table_info(rusty_activity_ai_reservations)');
    if (!aiReservationColumns.some(column => column.name === 'provider_model')) {
      this.sql.exec('ALTER TABLE rusty_activity_ai_reservations ADD COLUMN provider_model TEXT');
    }
    if (!aiReservationColumns.some(column => column.name === 'provider')) {
      this.sql.exec('ALTER TABLE rusty_activity_ai_reservations ADD COLUMN provider TEXT');
    }
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_ai_day_bucket ON rusty_activity_ai_reservations(day_utc,bucket,status)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_notification_records (record_type TEXT NOT NULL, record_id TEXT NOT NULL, state TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, parent_id TEXT, attempt_number INTEGER, payload_json TEXT NOT NULL, PRIMARY KEY(record_type,record_id))");
    const notificationColumns = new Set(rows(this.sql, 'PRAGMA table_info(rusty_activity_notification_records)').map(column => column.name));
    if (!notificationColumns.has('parent_id')) this.sql.exec('ALTER TABLE rusty_activity_notification_records ADD COLUMN parent_id TEXT');
    if (!notificationColumns.has('attempt_number')) this.sql.exec('ALTER TABLE rusty_activity_notification_records ADD COLUMN attempt_number INTEGER');
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_notification_pending ON rusty_activity_notification_records(record_type,state,created_at,record_id)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS idx_rusty_activity_notification_parent ON rusty_activity_notification_records(record_type,parent_id,attempt_number)");
    this.sql.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_rusty_activity_job_idempotency ON rusty_activity_notification_records(json_extract(payload_json,'$.idempotencyKey')) WHERE record_type='job'");
  }

  seedDay({
    dayUtc,
    fingerprint,
    seededAt,
    manifests,
    dailyCounts,
    heartbeatCounts = [],
    heartbeatCountInventoryStatus,
    heartbeatCountInventoryIssues,
    pendingPublicActions,
    unknownPublicActions,
    pendingCommunityReservations,
    uncertainCommunityReservations,
    publicActionUsageReservationOwnerInventoryStatus,
    pendingPublicActionUsageReservationOwners,
    unknownPublicActionUsageReservationOwners,
    publicActionUsageReservationOwnerInventoryIssues,
    communityReservations = [],
    lastPublicActionAt = null,
    lastPostAttemptAt = null,
    budgetGrant,
    snapshotImport = null
  }) {
    if (!validDay(dayUtc)) throw new Error('invalid-day-utc');
    const seededAtMs = isoTime(seededAt, 'seeded-at');
    if (seededAt.slice(0, 10) !== dayUtc) throw new Error('seed-day-mismatch');
    if (typeof fingerprint !== 'string' || !/^[a-f0-9]{64}$/u.test(fingerprint)) {
      throw new Error('invalid-seed-fingerprint');
    }
    if (!Array.isArray(manifests) || manifests.length > MAX_MANIFESTS) {
      throw new Error('invalid-manifest-batch');
    }
    if (!dailyCounts || dailyCounts.verified !== true || dailyCounts.postCountReadbackVerified !== true) {
      throw new Error('daily-counts-unverified');
    }
    const commentReplySeeded = Number(dailyCounts.commentReplyCommitted);
    const joinedCommentSeeded = Number(dailyCounts.joinedCommentCommitted);
    const postsSeeded = Number(dailyCounts.postsCommitted);
    const followSeeded = Number(dailyCounts.followCommitted);
    if (!Number.isSafeInteger(commentReplySeeded) || commentReplySeeded < 0 || commentReplySeeded > 50 ||
        !Number.isSafeInteger(joinedCommentSeeded) || joinedCommentSeeded < 0 || joinedCommentSeeded > 50 ||
        commentReplySeeded + joinedCommentSeeded > 50 ||
        !Number.isSafeInteger(postsSeeded) || postsSeeded < 0 || postsSeeded > 5 ||
        !Number.isSafeInteger(followSeeded) || followSeeded < 0 || followSeeded > COMMUNITY_ACTION_LIMITS.follow) {
      throw new Error('daily-counts-out-of-range');
    }
    const validatedSnapshotImport = validateSnapshotImport(snapshotImport, {
      dayUtc, fingerprint, seededAt, seededAtMs, dailyCounts
    });
    if (pendingPublicActions !== 0 || unknownPublicActions !== 0 ||
        pendingCommunityReservations !== 0 || uncertainCommunityReservations !== 0) {
      throw new Error('unresolved-public-actions-at-seed');
    }
    if (publicActionUsageReservationOwnerInventoryStatus !== 'complete' ||
        !Array.isArray(pendingPublicActionUsageReservationOwners) ||
        pendingPublicActionUsageReservationOwners.length !== 0 ||
        !Array.isArray(unknownPublicActionUsageReservationOwners) ||
        unknownPublicActionUsageReservationOwners.length !== 0 ||
        !Array.isArray(publicActionUsageReservationOwnerInventoryIssues) ||
        publicActionUsageReservationOwnerInventoryIssues.length !== 0) {
      throw new Error('unresolved-public-action-usage-reservations-at-seed');
    }
    const communityReservationSeed = validateSeedCommunityReservations(
      communityReservations, dayUtc, seededAtMs
    );
    if (communityReservationSeed.joined !== joinedCommentSeeded ||
        communityReservationSeed.follows !== followSeeded) {
      throw new Error('community-reservation-seed-count-mismatch');
    }
    if (heartbeatCountInventoryStatus !== 'complete' ||
        !Array.isArray(heartbeatCountInventoryIssues) ||
        heartbeatCountInventoryIssues.length !== 0) {
      throw new Error('heartbeat-count-inventory-incomplete-at-seed');
    }
    const seededHeartbeatCounts = validateHeartbeatCounts(heartbeatCounts);
    if (lastPublicActionAt !== null) {
      const lastActionMs = isoTime(lastPublicActionAt, 'last-public-action-at');
      if (lastActionMs > seededAtMs) throw new Error('invalid-last-public-action-at');
    }
    if (lastPostAttemptAt !== null) {
      const lastPostMs = isoTime(lastPostAttemptAt, 'last-post-attempt-at');
      if (lastPostMs > seededAtMs) throw new Error('invalid-last-post-attempt-at');
    }
    const grantId = requiredString(budgetGrant?.grantId, 'budget-grant-id', 128);
    const grantExpiresAtMs = isoTime(budgetGrant?.expiresAt, 'budget-grant-expires-at');
    if (grantExpiresAtMs <= seededAtMs) throw new Error('expired-budget-grant');
    // The production class's verifier always rejects. No environment flag,
    // request parameter or test mode can open this gate.
    if (this.verifyBudgetGrant(budgetGrant) !== true) {
      throw new Error('account-wide-durable-object-budget-unverified');
    }
    const validated = manifests.map(item => validateManifest(item, dayUtc));
    if (validated.some(item => item.kind === 'thread')) {
      throw new Error('thread-community-reservation-port-required');
    }
    const ids = new Set(validated.map(item => item.actionId));
    if (ids.size !== validated.length) throw new Error('duplicate-action-id');

    return this.storage.transactionSync(() => {
      const current = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
      const existingSnapshotAck = one(this.sql, 'SELECT * FROM rusty_activity_snapshot_import_ack WHERE singleton=1');
      if (current) {
        if (current.day_utc !== dayUtc || current.fingerprint !== fingerprint) {
          throw new Error('conflicting-or-previous-day-seed');
        }
        if (validatedSnapshotImport) {
          if (!existingSnapshotAck) throw new Error('snapshot-import-ack-missing');
          if (existingSnapshotAck.day_utc !== dayUtc ||
              existingSnapshotAck.snapshot_at !== validatedSnapshotImport.snapshotAt ||
              existingSnapshotAck.fingerprint !== fingerprint ||
              existingSnapshotAck.section_counts_json !== validatedSnapshotImport.sectionCountsJson ||
              Number(existingSnapshotAck.source_row_count) !== validatedSnapshotImport.sourceRowCount ||
              existingSnapshotAck.public_post_count_readback_json !== validatedSnapshotImport.publicPostCountReadbackJson ||
              existingSnapshotAck.d1_submitted_post_attempts_json !== validatedSnapshotImport.d1SubmittedPostAttemptsJson) {
            throw new Error('snapshot-import-ack-content-mismatch');
          }
        } else if (existingSnapshotAck) {
          throw new Error('snapshot-import-ack-omitted-on-replay');
        }
        const existingHeartbeatCounts = rows(this.sql,
          'SELECT heartbeat_id, comment_reply_count FROM rusty_activity_heartbeat_counts WHERE day_utc=? ORDER BY heartbeat_id',
          dayUtc).map(row => ({
          heartbeatId: row.heartbeat_id,
          commentReplyCount: Number(row.comment_reply_count)
        }));
        const existingActions = rows(this.sql,
          'SELECT action_id, day_utc, profile, kind, target_id, content_hash, expires_at, payload_json FROM rusty_activity_actions WHERE day_utc=? ORDER BY action_id',
          dayUtc);
        const existingCommunityReservations = rows(this.sql,
          'SELECT idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at FROM rusty_activity_community_reservation_seed WHERE day_utc=? ORDER BY idempotency_key',
          dayUtc);
        const seedMatches = current.comment_reply_seeded === commentReplySeeded &&
          Number(current.joined_comment_seeded ?? 0) === joinedCommentSeeded &&
          current.posts_seeded === postsSeeded &&
          Number(current.follow_seeded ?? 0) === followSeeded &&
          current.seed_last_public_action_at === lastPublicActionAt &&
          current.seed_last_post_attempt_at === lastPostAttemptAt &&
          JSON.stringify(existingHeartbeatCounts) === JSON.stringify(seededHeartbeatCounts) &&
          sameManifestBatch(existingActions, validated) &&
          sameCommunityReservationSeed(existingCommunityReservations, communityReservationSeed.reservations);
        if (!seedMatches) throw new Error('seed-fingerprint-content-mismatch');
        if (grantExpiresAtMs > Date.parse(current.budget_grant_expires_at)) {
          this.sql.exec('UPDATE rusty_activity_day SET budget_grant_id=?, budget_grant_expires_at=? WHERE singleton=1',
            grantId, budgetGrant.expiresAt);
        }
        const replayResult = {
          status: 'already-seeded',
          dayUtc,
          actionCount: existingActions.length,
          budgetGrantRefreshed: grantExpiresAtMs > Date.parse(current.budget_grant_expires_at)
        };
        replayResult.heartbeatCountInventoryStatus = 'complete';
        if (validatedSnapshotImport) replayResult.snapshotImportAcknowledged = true;
        return replayResult;
      }

      this.sql.exec(
        'INSERT INTO rusty_activity_day(singleton,day_utc,fingerprint,seeded_at,comment_reply_seeded,joined_comment_seeded,posts_seeded,follow_seeded,seed_last_public_action_at,last_post_attempt_at,seed_last_post_attempt_at,budget_grant_id,budget_grant_expires_at) VALUES(1,?,?,?,?,?,?,?,?,?,?,?,?)',
        dayUtc, fingerprint, seededAt, commentReplySeeded, joinedCommentSeeded, postsSeeded, followSeeded,
        lastPublicActionAt, lastPostAttemptAt, lastPostAttemptAt, grantId, budgetGrant.expiresAt
      );
      if (existingSnapshotAck) throw new Error('snapshot-import-ack-orphaned');
      if (validatedSnapshotImport) {
        this.sql.exec(
          'INSERT INTO rusty_activity_snapshot_import_ack(singleton,day_utc,snapshot_at,fingerprint,section_counts_json,source_row_count,public_post_count_readback_json,d1_submitted_post_attempts_json,acknowledged_at) VALUES(1,?,?,?,?,?,?,?,?)',
          dayUtc, validatedSnapshotImport.snapshotAt, fingerprint,
          validatedSnapshotImport.sectionCountsJson, validatedSnapshotImport.sourceRowCount,
          validatedSnapshotImport.publicPostCountReadbackJson, validatedSnapshotImport.d1SubmittedPostAttemptsJson, seededAt
        );
      }
      if (lastPublicActionAt !== null) {
        this.sql.exec('INSERT INTO rusty_activity_pacing(singleton,last_started_at) VALUES(1,?)', lastPublicActionAt);
      }
      for (const item of communityReservationSeed.reservations) {
        this.sql.exec(
          "INSERT INTO rusty_activity_community_reservation_seed(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at) VALUES(?,?,?,?,?,'settled',?,?,?)",
          item.idempotencyKey, item.dayUtc, item.bucket, item.actionType, item.amount,
          item.createdAt, item.updatedAt, item.settledAt
        );
      }

      for (const item of seededHeartbeatCounts) {
        this.sql.exec('INSERT INTO rusty_activity_heartbeat_counts(day_utc,heartbeat_id,comment_reply_count) VALUES(?,?,?)',
          dayUtc, item.heartbeatId, item.commentReplyCount);
      }
      for (const item of validated) {
        this.sql.exec(
          "INSERT INTO rusty_activity_actions(action_id,day_utc,profile,kind,target_id,content_hash,expires_at,payload_json,status) VALUES(?,?,?,?,?,?,?,?,'prepared')",
          item.actionId, item.dayUtc, item.profile, item.kind, item.targetId,
          item.contentHash, item.expiresAt, item.payloadJson
        );
      }
      const seedResult = { status: 'seeded', dayUtc, actionCount: validated.length };
      if (validatedSnapshotImport) seedResult.snapshotImportAcknowledged = true;
      return seedResult;
    });
  }


  /**
   * Read back the durable seed receipt written atomically by seedDay().
   * This is an exact storage observation, not a permission to publish.
   */
  getSeedAcknowledgement(expectedDayUtc = null) {
    if (expectedDayUtc !== null && !validDay(expectedDayUtc)) {
      throw new Error('invalid-seed-acknowledgement-day');
    }
    const day = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
    if (!day) {
      const orphanedAck = one(this.sql,
        'SELECT singleton FROM rusty_activity_snapshot_import_ack WHERE singleton=1');
      if (orphanedAck) throw new Error('seed-acknowledgement-snapshot-import-orphaned');
      return Object.freeze({ status: 'not-seeded' });
    }
    if (expectedDayUtc !== null && day.day_utc !== expectedDayUtc) {
      throw new Error('seed-acknowledgement-day-conflict');
    }
    const heartbeatCounts = rows(this.sql,
      'SELECT heartbeat_id,comment_reply_count FROM rusty_activity_heartbeat_counts WHERE day_utc=? ORDER BY heartbeat_id',
      day.day_utc).map(row => Object.freeze({
      heartbeatId: row.heartbeat_id,
      commentReplyCount: Number(row.comment_reply_count)
    }));
    const manifests = rows(this.sql,
      'SELECT action_id,day_utc,profile,kind,target_id,content_hash,expires_at,payload_json,status FROM rusty_activity_actions WHERE day_utc=? ORDER BY action_id',
      day.day_utc).map(row => Object.freeze({
      actionId: row.action_id,
      dayUtc: row.day_utc,
      profile: row.profile,
      kind: row.kind,
      targetId: row.target_id,
      contentHash: row.content_hash,
      expiresAt: row.expires_at,
      payloadJson: row.payload_json,
      status: row.status
    }));
    const snapshotAckRow = one(this.sql,
      'SELECT day_utc,snapshot_at,fingerprint,section_counts_json,source_row_count,public_post_count_readback_json,d1_submitted_post_attempts_json,acknowledged_at FROM rusty_activity_snapshot_import_ack WHERE singleton=1');
    let snapshotImport = null;
    if (snapshotAckRow) {
      if (snapshotAckRow.day_utc !== day.day_utc ||
          snapshotAckRow.fingerprint !== day.fingerprint) {
        throw new Error('seed-acknowledgement-snapshot-import-conflict');
      }
      try {
        snapshotImport = Object.freeze({
          snapshotAt: snapshotAckRow.snapshot_at,
          fingerprint: snapshotAckRow.fingerprint,
          sectionCounts: Object.freeze(JSON.parse(snapshotAckRow.section_counts_json)),
          sourceRowCount: Number(snapshotAckRow.source_row_count),
          publicPostCountReadback: Object.freeze(JSON.parse(
            snapshotAckRow.public_post_count_readback_json
          )),
          d1SubmittedPostAttempts: Object.freeze(JSON.parse(
            snapshotAckRow.d1_submitted_post_attempts_json
          )),
          acknowledgedAt: snapshotAckRow.acknowledged_at
        });
      } catch {
        throw new Error('seed-acknowledgement-snapshot-import-corrupt');
      }
    }
    const communityReservations = rows(this.sql,
      'SELECT idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at FROM rusty_activity_community_reservation_seed WHERE day_utc=? ORDER BY idempotency_key',
      day.day_utc).map(row => Object.freeze({
      idempotencyKey: row.idempotency_key,
      dayUtc: row.day_utc,
      bucket: row.bucket,
      actionType: row.action_type,
      amount: Number(row.amount),
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      settledAt: row.settled_at
    }));
    return Object.freeze({
      status: 'seeded',
      dayUtc: day.day_utc,
      fingerprint: day.fingerprint,
      seededAt: day.seeded_at,
      dailyCounts: Object.freeze({
        verified: true,
        postCountReadbackVerified: true,
        commentReplyCommitted: Number(day.comment_reply_seeded),
        joinedCommentCommitted: Number(day.joined_comment_seeded ?? 0),
        postsCommitted: Number(day.posts_seeded),
        followCommitted: Number(day.follow_seeded ?? 0)
      }),
      heartbeatCounts: Object.freeze(heartbeatCounts),
      manifests: Object.freeze(manifests),
      communityReservations: Object.freeze(communityReservations),
      lastPublicActionAt: day.seed_last_public_action_at ?? null,
      lastPostAttemptAt: day.seed_last_post_attempt_at ?? null,
      budgetGrant: Object.freeze({
        grantId: day.budget_grant_id,
        expiresAt: day.budget_grant_expires_at
      }),
      snapshotImport
    });
  }

  prepareAction({ manifest, now }) {
    const nowMs = isoTime(now, 'now');
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
      throw new Error('invalid-action-manifest');
    }
    const dayUtc = requiredString(manifest.dayUtc, 'day-utc', 10);
    if (!validDay(dayUtc) || now.slice(0, 10) !== dayUtc) throw new Error('action-day-mismatch');
    const action = validateManifest(manifest, dayUtc);
    if (action.expiresAtMs <= nowMs) throw new Error('prepared-action-expired');
    return this.storage.transactionSync(() => {
      const day = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
      if (!day || day.day_utc !== dayUtc) throw new Error('activity-day-not-seeded');
      if (Date.parse(day.budget_grant_expires_at) <= nowMs) {
        throw new Error('account-wide-durable-object-budget-grant-expired');
      }
      if (action.kind === 'thread') {
        this._getThreadReservationForAction({
          action_id: action.actionId,
          day_utc: action.dayUtc,
          profile: action.profile,
          target_id: action.targetId,
          payload_json: action.payloadJson
        }, 'pending');
      }
      const existing = one(this.sql, 'SELECT * FROM rusty_activity_actions WHERE action_id=?', action.actionId);
      if (existing) {
        const same = existing.day_utc === action.dayUtc &&
          existing.profile === action.profile &&
          existing.kind === action.kind &&
          existing.target_id === action.targetId &&
          existing.content_hash === action.contentHash &&
          existing.expires_at === action.expiresAt &&
          existing.payload_json === action.payloadJson;
        if (!same) throw new Error('conflicting-action-manifest');
        if (existing.status !== 'prepared') throw new Error('action-already-claimed');
        return { status: 'already-prepared', actionId: action.actionId };
      }
      if (action.kind === 'thread') {
        this._getThreadReservationForAction({
          action_id: action.actionId, day_utc: action.dayUtc, profile: action.profile,
          kind: action.kind, target_id: action.targetId, payload_json: action.payloadJson
        }, 'pending');
      }
      const actionCount = Number(one(this.sql,
        'SELECT COUNT(*) AS count FROM rusty_activity_actions WHERE day_utc=?', dayUtc)?.count ?? 0);
      if (actionCount >= MAX_MANIFESTS) throw new Error('prepared-action-queue-full');
      this.sql.exec(
        "INSERT INTO rusty_activity_actions(action_id,day_utc,profile,kind,target_id,content_hash,expires_at,payload_json,status) VALUES(?,?,?,?,?,?,?,?,'prepared')",
        action.actionId, action.dayUtc, action.profile, action.kind, action.targetId,
        action.contentHash, action.expiresAt, action.payloadJson
      );
      return { status: 'prepared', actionId: action.actionId };
    });
  }

  listPreparedActions({ dayUtc, profile, now, limit = 10 } = {}) {
    const nowMs = isoTime(now, 'now');
    if (!validDay(dayUtc) || now.slice(0, 10) !== dayUtc) throw new Error('action-day-mismatch');
    if (!['a', 'b'].includes(profile)) throw new Error('invalid-profile');
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 25) throw new Error('invalid-prepared-action-limit');
    const day = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
    if (!day || day.day_utc !== dayUtc) throw new Error('activity-day-not-seeded');
    if (Date.parse(day.budget_grant_expires_at) <= nowMs) {
      throw new Error('account-wide-durable-object-budget-grant-expired');
    }
    return rows(this.sql,
      "SELECT action_id, profile, kind, target_id, content_hash, expires_at, payload_json, status FROM rusty_activity_actions WHERE day_utc=? AND profile=? AND status='prepared' AND expires_at>? ORDER BY expires_at, action_id LIMIT ?",
      dayUtc, profile, now, limit
    ).map(row => ({
      actionId: row.action_id,
      profile: row.profile,
      kind: row.kind,
      targetId: row.target_id,
      contentHash: row.content_hash,
      expiresAt: row.expires_at,
      payloadJson: row.payload_json,
      status: row.status
    }));
  }

  listStartedActions({ dayUtc, profile, now, limit = 10 } = {}) {
    isoTime(now, 'now');
    if (!validDay(dayUtc)) throw new Error('invalid-day-utc');
    if (!['a', 'b'].includes(profile)) throw new Error('invalid-profile');
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 25) throw new Error('invalid-recovery-action-limit');
    const day = one(this.sql, 'SELECT day_utc FROM rusty_activity_day WHERE singleton=1');
    if (!day || day.day_utc !== dayUtc) throw new Error('activity-day-not-seeded');
    // Recovery is GET-only and must remain available after the send grant expires
    // or the UTC day boundary; it never creates a new public-action claim.
    return rows(this.sql,
      "SELECT action_id, profile, kind, target_id, content_hash, expires_at, payload_json, started_at, claim_token FROM rusty_activity_actions WHERE day_utc=? AND profile=? AND status='started' AND started_at<=? ORDER BY started_at, action_id LIMIT ?",
      dayUtc, profile, now, limit
    ).map(row => ({
      actionId: row.action_id,
      profile: row.profile,
      kind: row.kind,
      targetId: row.target_id,
      contentHash: row.content_hash,
      expiresAt: row.expires_at,
      payloadJson: row.payload_json,
      startedAt: row.started_at,
      claimToken: requiredString(row.claim_token, 'claim-token', 128)
    }));
  }

  _getThreadReservationForAction(action, expectedStatus = 'pending') {
    let payload;
    try { payload = JSON.parse(action?.payload_json ?? ''); } catch {
      throw new Error('thread-community-reservation-manifest-payload-invalid');
    }
    const reservationKey = requiredString(payload?.communityReservationKey,
      'thread-community-reservation-key', 256);
    const reservation = this.getCommunityActionReservation(reservationKey);
    const job = this.getJob(action.action_id);
    const intentRecord = this._getNotificationState('action_intent', action.action_id);
    const intent = intentRecord?.intent ?? null;
    const expectedKey = job
      ? `${job.idempotencyKey}:community:${action.day_utc}:${job.nextAttemptAt ?? 'first-attempt'}`
      : null;
    if (!reservation || reservation.idempotencyKey !== reservationKey ||
        reservation.dayUtc !== action.day_utc ||
        reservation.bucket !== 'ordinary_comment' ||
        reservation.actionType !== 'thread-participation' ||
        reservation.status !== expectedStatus ||
        reservation.jobId !== action.action_id ||
        !job || job.id !== action.action_id || job.kind !== 'thread-participation' ||
        job.payload?.communityReservationKey !== reservationKey ||
        expectedKey !== reservationKey || job.sourceId !== action.target_id ||
        !intentRecord || intentRecord.jobId !== action.action_id ||
        !intent || intent.id !== action.action_id ||
        intent.idempotencyKey !== job.idempotencyKey ||
        intent.kind !== 'thread-participation' ||
        intent.sourceId !== job.sourceId ||
        intent.workProfile !== action.profile) {
      throw new Error('thread-community-reservation-owner-or-state-mismatch');
    }
    return reservation;
  }

  claimAction({ actionId, profile, heartbeatId, now }) {
    actionId = requiredString(actionId, 'action-id', 128);
    heartbeatId = requiredString(heartbeatId, 'heartbeat-id', 128);
    if (!['a', 'b'].includes(profile)) throw new Error('invalid-profile');
    const nowMs = isoTime(now, 'now');
    return this.storage.transactionSync(() => {
      const day = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
      if (!day || day.day_utc !== now.slice(0, 10)) throw new Error('activity-day-not-seeded');
      if (Date.parse(day.budget_grant_expires_at) <= nowMs) throw new Error('account-wide-durable-object-budget-grant-expired');
      const activeRun = this._getNotificationState('heartbeat_state', 'singleton')?.activeRun ?? null;
      const activeStartedAtMs = Date.parse(activeRun?.startedAt ?? '');
      const activeLeaseExpiryMs = Date.parse(activeRun?.leaseExpiresAt ?? '');
      if (activeRun?.runId !== heartbeatId ||
          !Number.isFinite(activeStartedAtMs) || activeStartedAtMs > nowMs ||
          !Number.isFinite(activeLeaseExpiryMs) || activeLeaseExpiryMs <= nowMs) {
        throw new Error('heartbeat-lease-not-owned-or-expired');
      }
      const action = one(this.sql, 'SELECT * FROM rusty_activity_actions WHERE action_id=?', actionId);
      if (!action || action.status !== 'prepared') throw new Error('action-not-prepared');
      if (action.day_utc !== day.day_utc || action.profile !== profile) throw new Error('action-ownership-mismatch');
      if (action.kind === 'post' && profile !== 'a') throw new Error('profile-post-ownership-mismatch');
      if (Date.parse(action.expires_at) <= nowMs) throw new Error('prepared-action-expired');

      const commentAction = COMMENT_KINDS.has(action.kind);
      const countKinds = commentAction ? ['comment', 'reply', 'thread'] : ['post'];
      const placeholders = countKinds.map(() => '?').join(',');
      const dailyActions = Number(one(this.sql,
        'SELECT COUNT(*) AS count FROM rusty_activity_actions WHERE day_utc=? AND kind IN (' +
        placeholders + ") AND status IN ('started','verified','quarantined')",
        day.day_utc, ...countKinds)?.count ?? 0);
      const sharedCommentBudget = commentAction
        ? this.getSharedCommentReplyBudgetSnapshot(now)
        : null;
      if (commentAction && sharedCommentBudget?.status !== 'ok') {
        throw new Error('shared-comment-reply-budget-unavailable');
      }
      const threadReservation = action.kind === 'thread'
        ? this._getThreadReservationForAction(action, 'pending')
        : null;
      const dailyCommitted = commentAction
        ? sharedCommentBudget.committed
        : Number(day.posts_seeded) + dailyActions;
      const dailyLimit = commentAction ? 50 : 5;
      // A thread's exact pending reservation already occupies its one daily
      // slot. It may consume that reserved slot at 50/50, but cannot exceed it.
      if (commentAction
        ? (threadReservation ? dailyCommitted > dailyLimit : dailyCommitted >= dailyLimit)
        : dailyCommitted >= dailyLimit) {
        throw new Error(commentAction ? 'daily-comment-reply-cap-reached' : 'daily-post-cap-reached');
      }

      if (commentAction) {
        const seededHeartbeatCount = Number(one(this.sql,
          'SELECT comment_reply_count FROM rusty_activity_heartbeat_counts WHERE day_utc=? AND heartbeat_id=?',
          day.day_utc, heartbeatId)?.comment_reply_count ?? 0);
        const heartbeatActions = Number(one(this.sql,
          "SELECT COUNT(*) AS count FROM rusty_activity_actions WHERE day_utc=? AND heartbeat_id=? AND kind IN ('comment','reply','thread') AND status IN ('started','verified','quarantined')",
          day.day_utc, heartbeatId)?.count ?? 0);
        if (seededHeartbeatCount + heartbeatActions >= 3) throw new Error('heartbeat-comment-reply-cap-reached');
        const pacingHold = getProfileCommentPacingHold({
          now,
          actionProfile: action.profile,
          currentWorkProfile: profile,
          // The reserved thread unit is this action, not prior activity for
          // the paced-opportunity check.
          sharedCommitted: threadReservation ? dailyCommitted - 1 : dailyCommitted
        });
        if (pacingHold) {
          const error = new Error(pacingHold.reason);
          error.code = pacingHold.reason;
          error.nextAttemptAt = pacingHold.nextAttemptAt;
          throw error;
        }
      } else if (day.last_post_attempt_at !== null &&
          nowMs - Date.parse(day.last_post_attempt_at) < POST_COOLDOWN_MS) {
        const error = new Error('post-cooldown-active');
        error.nextAttemptAt = new Date(Date.parse(day.last_post_attempt_at) + POST_COOLDOWN_MS).toISOString();
        throw error;
      }

      const pacing = one(this.sql, 'SELECT last_started_at FROM rusty_activity_pacing WHERE singleton=1');
      if (pacing && nowMs - Date.parse(pacing.last_started_at) < PUBLIC_ACTION_MIN_GAP_MS) {
        const error = new Error('shared-public-action-spacing-not-met');
        error.nextAttemptAt = new Date(Date.parse(pacing.last_started_at) + PUBLIC_ACTION_MIN_GAP_MS).toISOString();
        throw error;
      }

      const claimToken = requiredString(this.tokenFactory(), 'claim-token', 128);
      this.sql.exec(
        "UPDATE rusty_activity_actions SET status='started', claim_token=?, heartbeat_id=?, started_at=? WHERE action_id=? AND status='prepared'",
        claimToken, heartbeatId, now, actionId
      );
      this.sql.exec(
        'INSERT INTO rusty_activity_pacing(singleton,last_started_at) VALUES(1,?) ON CONFLICT(singleton) DO UPDATE SET last_started_at=excluded.last_started_at',
        now
      );
      if (action.kind === 'post') {
        this.sql.exec('UPDATE rusty_activity_day SET last_post_attempt_at=? WHERE singleton=1', now);
      }
      if (threadReservation) {
        this.sql.exec(
          "UPDATE rusty_activity_community_reservations SET status='started',updated_at=? WHERE idempotency_key=? AND status='pending'",
          now, threadReservation.idempotencyKey
        );
        const claimedReservation = this.getCommunityActionReservation(threadReservation.idempotencyKey);
        if (claimedReservation?.status !== 'started') {
          throw new Error('thread-community-reservation-claim-not-confirmed');
        }
        const afterClaim = this.getSharedCommentReplyBudgetSnapshot(now);
        if (afterClaim.status !== 'ok' || afterClaim.committed !== dailyCommitted) {
          throw new Error('thread-community-reservation-claim-budget-parity-failed');
        }
      }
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

  _getThreadTransportEvidence(action) {
    const actionId = requiredString(action?.action_id, 'thread-outcome-action-id', 200);
    const intentRecord = this._getNotificationState('action_intent', actionId);
    const intent = intentRecord?.intent;
    if (!intentRecord || intentRecord.jobId !== actionId ||
        intent?.id !== actionId || intent.kind !== 'thread-participation') {
      throw new Error('thread-action-outcome-intent-missing-or-mismatched');
    }
    const idempotencyKey = requiredString(intent.idempotencyKey, 'thread-outcome-idempotency-key', 256);
    const history = this.getPublicOutcomeHistory(actionId);
    const allowedTransport = ['not-sent', 'rejected', 'accepted', 'timeout', 'unknown-before-recovery', 'disabled'];
    const original = history[0];
    const transportOutcome = original?.transportOutcome;
    if (!history.length || original?.communityReservationReleased === true ||
        !allowedTransport.includes(transportOutcome) ||
        history.some(entry => !entry || entry.actionId !== actionId ||
          entry.idempotencyKey !== idempotencyKey ||
          (entry.kind !== undefined && entry.kind !== 'thread-participation') ||
          entry.transportOutcome !== transportOutcome)) {
      throw new Error('thread-action-outcome-history-identity-or-transport-mismatch');
    }
    return { intent, history, transportOutcome };
  }

  recordActionResult({ actionId, claimToken, proof = null, now = new Date().toISOString() }) {
    actionId = requiredString(actionId, 'action-id', 128);
    claimToken = requiredString(claimToken, 'claim-token', 128);
    const resultAtMs = isoTime(now, 'action-result-time');
    return this.storage.transactionSync(() => {
      const action = one(this.sql,
        'SELECT action_id, status, claim_token, profile, kind, target_id, content_hash, started_at, day_utc, payload_json, readback_json, slot_released FROM rusty_activity_actions WHERE action_id=?',
        actionId);
      if (!action || action.claim_token !== claimToken) throw new Error('action-claim-mismatch');
      if (action.status === 'verified') return { status: 'verified', actionId, idempotent: true };
      if (action.status === 'quarantined' && action.slot_released === 1) {
        const saved = this._getThreadTransportEvidence(action);
        const releaseMarker = saved.history[saved.history.length - 1];
        if (saved.history.length < 2 ||
            releaseMarker?.actionId !== actionId ||
            releaseMarker?.idempotencyKey !== saved.intent.idempotencyKey ||
            releaseMarker?.kind !== 'thread-participation' ||
            releaseMarker?.communityReservationReleased !== true ||
            releaseMarker?.transportOutcome !== saved.transportOutcome ||
            releaseMarker?.resolution?.state !== 'not-visible' ||
            releaseMarker?.resolution?.retryable !== false ||
            !['not-sent', 'rejected'].includes(saved.transportOutcome)) {
          throw new Error('community-reservation-release-marker-missing-or-mismatched');
        }
        return { status: 'quarantined', actionId, idempotent: true, slotReleased: true };
      }
      if (!['started', 'quarantined'].includes(action.status)) throw new Error('action-not-started');

      let previousProof = null;
      if (action.readback_json) {
        try { previousProof = JSON.parse(action.readback_json); } catch {
          throw new Error('action-readback-proof-corrupt');
        }
      }
      const expectedReservationStatus = action.status === 'started' ? 'started' : 'uncertain';
      const threadReservation = action.kind === 'thread'
        ? this._getThreadReservationForAction(action, expectedReservationStatus)
        : null;
      const threadTransport = threadReservation ? this._getThreadTransportEvidence(action) : null;
      const accountingAt = threadReservation ? `${action.day_utc}T23:59:59.999Z` : null;
      const threadBudgetBefore = threadReservation
        ? this.getSharedCommentReplyBudgetSnapshot(accountingAt)
        : null;
      if (threadReservation && threadBudgetBefore.status !== 'ok') {
        throw new Error('thread-community-reservation-result-budget-unavailable');
      }

      let readbackAt = null;
      try { readbackAt = isoTime(proof?.readbackAt, 'readback-at'); } catch { readbackAt = null; }
      const startedAtMs = Date.parse(action.started_at ?? '');
      const readbackTimeValid = readbackAt !== null &&
        Number.isFinite(startedAtMs) &&
        readbackAt >= startedAtMs &&
        readbackAt <= resultAtMs;
      const safeOutcomeRef = typeof proof?.outcomeRef === 'string' &&
        proof.outcomeRef.length > 0 && proof.outcomeRef.length <= 256 ? proof.outcomeRef : null;
      const expectedVerificationSource = action.kind === 'post'
        ? 'rendered-public-profile' : 'rendered-public-post-page';
      const exactCommentIdentity = !['comment', 'reply', 'thread'].includes(action.kind) || (
        typeof proof?.remoteId === 'string' &&
        proof.remoteId.length > 0 && proof.remoteId.length <= 256 &&
        proof?.renderedBadgeCommentId === proof.remoteId &&
        (proof?.threadListed === true ||
          (proof?.profileListed === true && proof?.parentRelationConfirmed === true))
      );
      const exactPostIdentity = action.kind !== 'post' || (
        typeof proof?.remoteId === 'string' &&
        proof.remoteId.length > 0 && proof.remoteId.length <= 256 &&
        proof?.renderedBadgePostId === proof.remoteId &&
        proof?.profileListed === true &&
        proof?.profileTab === 'Posts'
      );
      const exactIdentity = proof?.verificationSource === expectedVerificationSource &&
        proof?.profile === action.profile &&
        proof?.kind === action.kind &&
        (proof?.targetId ?? null) === (action.target_id ?? null) &&
        proof?.contentHash === action.content_hash &&
        proof?.readbackStatusCode === 200 &&
        readbackTimeValid &&
        safeOutcomeRef !== null &&
        exactCommentIdentity &&
        exactPostIdentity;
      const proofTransportOutcome = ['not-sent', 'rejected', 'accepted', 'timeout', 'unknown-before-recovery', 'disabled']
        .includes(proof?.transportOutcome) ? proof.transportOutcome : null;
      const transportOutcome = threadTransport?.transportOutcome ?? proofTransportOutcome;
      const transportMatchesSaved = threadTransport === null ||
        proofTransportOutcome === threadTransport.transportOutcome;
      const originalTransportOutcome = threadTransport?.transportOutcome ?? transportOutcome;
      const confirmed = action.status === 'started' &&
        transportMatchesSaved &&
        proof?.visible === true &&
        proof?.verifiedBadge === true &&
        exactIdentity;
      const notVisibleConfirmed = threadReservation !== null &&
        transportMatchesSaved &&
        proof?.visible === false &&
        proof?.authoritative === true &&
        ['not-sent', 'rejected'].includes(originalTransportOutcome) &&
        exactIdentity;
      // A later GET-only reconciliation may release a quarantined reservation,
      // but it must preserve the first durable transport result. It cannot
      // rewrite accepted/timeout/unknown into a pre-POST rejection.
      const originalTransportAllowsRelease = threadTransport !== null &&
        transportMatchesSaved &&
        ['not-sent', 'rejected'].includes(originalTransportOutcome) &&
        (action.status === 'started' ||
          (previousProof?.visible !== true &&
           previousProof?.transportOutcome === originalTransportOutcome));
      const slotReleased = notVisibleConfirmed && originalTransportAllowsRelease;
      if (action.status === 'quarantined' && !slotReleased) {
        return { status: 'quarantined', actionId, idempotent: true };
      }

      const status = confirmed ? 'verified' : 'quarantined';
      const proofSummary = {
        verificationSource: ['rendered-public-profile', 'rendered-public-post-page'].includes(proof?.verificationSource) ? proof.verificationSource : null,
        visible: proof?.visible === true,
        authoritative: proof?.authoritative === true,
        transportOutcome: threadReservation ? originalTransportOutcome : transportOutcome,
        transportMatchesSaved,
        verifiedBadge: proof?.verifiedBadge === true,
        profile: ['a', 'b'].includes(proof?.profile) ? proof.profile : null,
        kind: ACTION_KINDS.has(proof?.kind) ? proof.kind : null,
        targetId: typeof proof?.targetId === 'string' ? proof.targetId : null,
        contentHash: typeof proof?.contentHash === 'string' ? proof.contentHash : null,
        remoteId: typeof proof?.remoteId === 'string' ? proof.remoteId.slice(0, 256) : null,
        renderedBadgeCommentId: typeof proof?.renderedBadgeCommentId === 'string' ? proof.renderedBadgeCommentId.slice(0, 256) : null,
        renderedBadgePostId: typeof proof?.renderedBadgePostId === 'string' ? proof.renderedBadgePostId.slice(0, 256) : null,
        threadListed: proof?.threadListed === true,
        profileListed: proof?.profileListed === true,
        parentRelationConfirmed: proof?.parentRelationConfirmed === true,
        profileTab: proof?.profileTab === 'Posts' ? 'Posts' : null,
        readbackStatusCode: Number.isInteger(proof?.readbackStatusCode) ? proof.readbackStatusCode : null,
        readbackAt: readbackAt === null ? null : proof.readbackAt,
        outcomeRef: safeOutcomeRef,
        publicText: confirmed && typeof proof?.publicText === 'string' && proof.publicText.trim()
          ? proof.publicText.trim().slice(0, 320) : null,
        submolt: confirmed && typeof proof?.submolt === 'string' ? proof.submolt.slice(0, 80) : '',
        inspirationIds: confirmed && Array.isArray(proof?.inspirationIds)
          ? proof.inspirationIds.filter(value => typeof value === 'string').slice(0, 6) : []
      };
      if (slotReleased) {
        this._appendPublicOutcomeInTransaction(actionId, {
          actionId,
          idempotencyKey: threadTransport.intent.idempotencyKey,
          kind: 'thread-participation',
          transportOutcome: originalTransportOutcome,
          resolution: { state: 'not-visible', retryable: false },
          communityReservationReleased: true
        }, now);
      }
      this.sql.exec(
        "UPDATE rusty_activity_actions SET status=?, outcome_ref=?, verified_badge=?, readback_json=?, slot_released=? WHERE action_id=? AND status=? AND claim_token=?",
        status, safeOutcomeRef, proof?.verifiedBadge === true ? 1 : 0,
        JSON.stringify(proofSummary), slotReleased ? 1 : 0,
        actionId, action.status, claimToken
      );
      if (threadReservation) {
        const reservationStatus = confirmed ? 'settled' : slotReleased ? 'released' : 'uncertain';
        const settledAt = confirmed ? proof.readbackAt : null;
        this.sql.exec(
          "UPDATE rusty_activity_community_reservations SET status=?,updated_at=?,settled_at=? WHERE idempotency_key=? AND status=?",
          reservationStatus, confirmed ? settledAt : now, settledAt,
          threadReservation.idempotencyKey, expectedReservationStatus
        );
        const savedReservation = this.getCommunityActionReservation(threadReservation.idempotencyKey);
        if (savedReservation?.status !== reservationStatus) {
          throw new Error('thread-community-reservation-result-not-confirmed');
        }
        const afterResult = this.getSharedCommentReplyBudgetSnapshot(accountingAt);
        const expectedCommitted = threadBudgetBefore.committed - (slotReleased ? 1 : 0);
        if (afterResult.status !== 'ok' || afterResult.committed !== expectedCommitted) {
          throw new Error('thread-community-reservation-result-budget-parity-failed');
        }
      }
      return {
        status, actionId, idempotent: false,
        ...(slotReleased ? { slotReleased: true } : {})
      };
    });
  }

  // Offline-only allowance seed. Production remains blocked by the enclosing DO's
  // permanently rejecting budget-grant verifier; this state machine is not bound.
  seedAiAllowance({ dayUtc, verified, dailyNeuronLimit, workingNeuronLimit, invocationLimit, bucketLimits }) {
    const day = one(this.sql, 'SELECT day_utc FROM rusty_activity_day WHERE singleton=1');
    if (!day || day.day_utc !== dayUtc) throw new Error('ai-allowance-day-not-seeded');
    if (verified !== true || dailyNeuronLimit !== 10_000 ||
        !Number.isSafeInteger(workingNeuronLimit) || workingNeuronLimit < 1 || workingNeuronLimit > 6_748 ||
        invocationLimit !== 189 || !bucketLimits || typeof bucketLimits !== 'object' || Array.isArray(bucketLimits)) {
      throw new Error('ai-allowance-unverified-or-out-of-range');
    }
    const entries = Object.entries(bucketLimits);
    if (!entries.length || entries.some(([bucket, limit]) =>
      !/^[a-zA-Z][a-zA-Z0-9]{1,63}$/u.test(bucket) ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > workingNeuronLimit)) {
      throw new Error('invalid-ai-bucket-limits');
    }
    const parentBuckets = new Set(Object.values(AI_BUCKET_PARENTS));
    const total = entries.reduce((sum, [bucket, limit]) => sum + (parentBuckets.has(bucket) ? 0 : limit), 0);
    if (total > workingNeuronLimit) throw new Error('ai-bucket-limits-exceed-working-limit');
    for (const [parent, children] of Object.entries(AI_BUCKET_CHILDREN)) {
      const childTotal = children.reduce((sum, child) => sum + (bucketLimits[child] ?? 0), 0);
      if (childTotal > 0 && (!Number.isSafeInteger(bucketLimits[parent]) || childTotal < 1 ||
          bucketLimits[parent] < 1 || bucketLimits[parent] > workingNeuronLimit)) {
        throw new Error('invalid-ai-parent-bucket-limit');
      }
    }
    const bucketJson = JSON.stringify(Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b))));
    return this.storage.transactionSync(() => {
      const existing = one(this.sql, 'SELECT * FROM rusty_activity_ai_budget WHERE day_utc=?', dayUtc);
      if (existing) {
        if (existing.day_utc !== dayUtc || existing.daily_neuron_limit !== dailyNeuronLimit ||
            existing.working_neuron_limit !== workingNeuronLimit || existing.invocation_limit !== invocationLimit ||
            existing.bucket_limits_json !== bucketJson) throw new Error('conflicting-ai-allowance-seed');
        return { status: 'already-seeded', dayUtc };
      }
      this.sql.exec(
        'INSERT INTO rusty_activity_ai_budget(day_utc,daily_neuron_limit,working_neuron_limit,invocation_limit,bucket_limits_json,quota_lock_json) VALUES(?,?,?,?,?,NULL)',
        dayUtc, dailyNeuronLimit, workingNeuronLimit, invocationLimit, bucketJson
      );
      return { status: 'seeded', dayUtc };
    });
  }

  reserveUsage(bucket, estimatedNeurons, reservationId, at, {
    provider = null, providerModel = null
  } = {}) {
    requiredString(bucket, 'ai-bucket', 64);
    requiredString(reservationId, 'ai-reservation-id', 160);
    isoTime(at, 'ai-reservation-time');
    if ((provider === null) !== (providerModel === null)) {
      throw new Error('incomplete-ai-provider-attribution');
    }
    if (provider !== null && (provider !== 'cloudflare-workers-ai' ||
        typeof providerModel !== 'string' || !/^@[a-z0-9][a-z0-9/_-]{2,119}$/iu.test(providerModel))) {
      throw new Error('invalid-ai-provider-attribution');
    }
    if (!Number.isSafeInteger(estimatedNeurons) || estimatedNeurons < 1) throw new Error('invalid-ai-neuron-estimate');
    const purpose = reservationId.startsWith('ai-writing:')
      ? (reservationId.slice('ai-writing:'.length).split(':', 1)[0] || bucket)
      : reservationId.startsWith('ai-') && reservationId.includes(':')
        ? reservationId.slice(3, reservationId.indexOf(':')) : bucket;
    if (!/^[a-z0-9-]{2,40}$/u.test(purpose)) throw new Error('invalid-ai-reservation-purpose');
    return this.storage.transactionSync(() => {
      const budget = one(this.sql, 'SELECT * FROM rusty_activity_ai_budget WHERE day_utc=?', at.slice(0, 10));
      if (!budget || budget.day_utc !== at.slice(0, 10)) return { ok: false, reason: 'ai-allowance-unseeded-or-stale' };
      if (budget.quota_lock_json) return { ok: false, reason: 'ai-daily-quota-locked' };
      const existing = one(this.sql, 'SELECT * FROM rusty_activity_ai_reservations WHERE reservation_id=?', reservationId);
      if (existing) {
        if (existing.day_utc !== budget.day_utc || existing.bucket !== bucket ||
            existing.estimated_neurons !== estimatedNeurons || existing.reserved_at !== at ||
            existing.purpose !== purpose || (existing.provider ?? null) !== provider ||
            (existing.provider_model ?? null) !== providerModel) {
          throw new Error('conflicting-ai-reservation-id');
        }
        return { ok: false, reason: 'ai-reservation-replay-held', reservation: { id: existing.reservation_id, status: existing.status } };
      }
      const bucketLimits = JSON.parse(budget.bucket_limits_json);
      const bucketLimit = bucketLimits[bucket];
      if (!Number.isSafeInteger(bucketLimit)) return { ok: false, reason: 'unknown-ai-bucket' };
      const totals = one(this.sql,
        "SELECT COUNT(*) AS invocations, COALESCE(SUM(CASE WHEN status='settled' THEN actual_neurons ELSE estimated_neurons END),0) AS neurons, COALESCE(SUM(CASE WHEN bucket=? THEN CASE WHEN status='settled' THEN actual_neurons ELSE estimated_neurons END ELSE 0 END),0) AS bucket_neurons FROM rusty_activity_ai_reservations WHERE day_utc=?",
        bucket, budget.day_utc);
      if (Number(totals.invocations) >= budget.invocation_limit) return { ok: false, reason: 'ai-invocation-limit' };
      if (Number(totals.neurons) + estimatedNeurons > Math.min(budget.working_neuron_limit, budget.daily_neuron_limit)) {
        return { ok: false, reason: 'ai-neuron-limit' };
      }
      if (Number(totals.bucket_neurons) + estimatedNeurons > bucketLimit) return { ok: false, reason: 'ai-bucket-limit' };
      const parentBucket = AI_BUCKET_PARENTS[bucket];
      if (parentBucket) {
        const children = AI_BUCKET_CHILDREN[parentBucket];
        const parentLimit = bucketLimits[parentBucket];
        if (!Number.isSafeInteger(parentLimit)) return { ok: false, reason: 'ai-parent-bucket-unconfigured' };
        const placeholders = children.map(() => '?').join(',');
        const parentTotals = one(this.sql,
          "SELECT COALESCE(SUM(CASE WHEN status='settled' THEN actual_neurons ELSE estimated_neurons END),0) AS parent_neurons FROM rusty_activity_ai_reservations WHERE day_utc=? AND bucket IN (" + placeholders + ")",
          budget.day_utc, ...children);
        if (Number(parentTotals.parent_neurons) + estimatedNeurons > parentLimit) {
          return { ok: false, reason: 'ai-parent-bucket-limit' };
        }
      }
      this.sql.exec(
        "INSERT INTO rusty_activity_ai_reservations(reservation_id,day_utc,bucket,estimated_neurons,actual_neurons,purpose,reserved_at,settled_at,usage_source,status,provider,provider_model) VALUES(?,?,?,?,NULL,?,?,NULL,NULL,'pending',?,?)",
        reservationId, budget.day_utc, bucket, estimatedNeurons, purpose, at, provider, providerModel
      );
      return { ok: true, reservation: {
        id: reservationId, status: 'pending',
        ...(provider !== null ? { provider, providerModel } : {})
      } };
    });
  }

  settleUsage(reservationId, actualNeurons, { usageSource = 'estimated' } = {}) {
    requiredString(reservationId, 'ai-reservation-id', 160);
    if (!Number.isSafeInteger(actualNeurons) || actualNeurons < 0 ||
        !['estimated', 'measured'].includes(usageSource)) throw new Error('invalid-ai-settlement');
    const settledAt = new Date().toISOString();
    return this.storage.transactionSync(() => {
      const reservation = one(this.sql, 'SELECT * FROM rusty_activity_ai_reservations WHERE reservation_id=?', reservationId);
      if (!reservation) throw new Error('unknown-ai-reservation');
      if (reservation.status === 'settled') {
        if (reservation.actual_neurons !== actualNeurons || reservation.usage_source !== usageSource) {
          throw new Error('conflicting-ai-settlement');
        }
        return true;
      }
      const budget = one(this.sql, 'SELECT * FROM rusty_activity_ai_budget WHERE day_utc=?', reservation.day_utc);
      const totals = one(this.sql,
        "SELECT COALESCE(SUM(CASE WHEN status='settled' THEN actual_neurons ELSE estimated_neurons END),0) AS neurons, COALESCE(SUM(CASE WHEN bucket=? THEN CASE WHEN status='settled' THEN actual_neurons ELSE estimated_neurons END ELSE 0 END),0) AS bucket_neurons FROM rusty_activity_ai_reservations WHERE day_utc=?",
        reservation.bucket, reservation.day_utc);
      const projected = Number(totals.neurons) - reservation.estimated_neurons + actualNeurons;
      const projectedBucket = Number(totals.bucket_neurons) - reservation.estimated_neurons + actualNeurons;
      const bucketLimits = JSON.parse(budget?.bucket_limits_json ?? '{}');
      const parentBucket = AI_BUCKET_PARENTS[reservation.bucket];
      let projectedParent = null;
      if (parentBucket) {
        const children = AI_BUCKET_CHILDREN[parentBucket];
        const placeholders = children.map(() => '?').join(',');
        const parentTotals = one(this.sql,
          "SELECT COALESCE(SUM(CASE WHEN status='settled' THEN actual_neurons ELSE estimated_neurons END),0) AS parent_neurons FROM rusty_activity_ai_reservations WHERE day_utc=? AND bucket IN (" + placeholders + ")",
          reservation.day_utc, ...children);
        projectedParent = Number(parentTotals.parent_neurons) - reservation.estimated_neurons + actualNeurons;
      }
      this.sql.exec(
        "UPDATE rusty_activity_ai_reservations SET actual_neurons=?,settled_at=?,usage_source=?,status='settled' WHERE reservation_id=? AND status='pending'",
        actualNeurons, settledAt, usageSource, reservationId
      );
      if (budget && (projected > Math.min(budget.working_neuron_limit, budget.daily_neuron_limit) ||
          projectedBucket > (bucketLimits[reservation.bucket] ?? 0) ||
          (parentBucket && projectedParent > (bucketLimits[parentBucket] ?? 0)))) {
        const lock = {
          dayUtc: reservation.day_utc, lockedAt: settledAt,
          resetAt: new Date(Date.parse(reservation.day_utc + 'T00:00:00.000Z') + 86_400_000).toISOString(),
          reason: parentBucket && projectedParent > (bucketLimits[parentBucket] ?? 0)
            ? 'measured-ai-usage-exceeded-parent-bucket-reserve'
            : projectedBucket > (bucketLimits[reservation.bucket] ?? 0)
              ? 'measured-ai-usage-exceeded-bucket-reserve' : 'measured-ai-usage-exceeded-working-reserve',
          model: null
        };
        this.sql.exec('UPDATE rusty_activity_ai_budget SET quota_lock_json=? WHERE day_utc=?', JSON.stringify(lock), reservation.day_utc);
      }
      return true;
    });
  }

  getCommunityActionReservation(idempotencyKey) {
    requiredString(idempotencyKey, 'community-reservation-key', 256);
    const live = one(this.sql,
      'SELECT * FROM rusty_activity_community_reservations WHERE idempotency_key=?',
      idempotencyKey);
    const row = live ?? one(this.sql,
      'SELECT * FROM rusty_activity_community_reservation_seed WHERE idempotency_key=?',
      idempotencyKey);
    return row ? {
      idempotencyKey: row.idempotency_key, dayUtc: row.day_utc, bucket: row.bucket,
      actionType: row.action_type, amount: Number(row.amount), status: row.status,
      createdAt: row.created_at, updatedAt: row.updated_at, settledAt: row.settled_at ?? null,
      ...(row.job_id ? { jobId: row.job_id } : {}),
      ...(live ? {} : { seeded: true })
    } : null;
  }

  getCommunityActionBudgetSnapshot(now = new Date().toISOString()) {
    isoTime(now, 'community-budget-time');
    const dayUtc = now.slice(0, 10);
    const day = one(this.sql, 'SELECT day_utc,follow_seeded,joined_comment_seeded FROM rusty_activity_day WHERE singleton=1');
    if (!day || day.day_utc !== dayUtc) {
      return { dayUtc, status: 'unknown', available: false, reason: 'community-action-ledger-unseeded-or-stale', buckets: {} };
    }
    const records = rows(this.sql,
      "SELECT bucket,status,COUNT(*) AS count FROM rusty_activity_community_reservations " +
      "WHERE day_utc=? AND status IN ('settled','pending','started','uncertain') GROUP BY bucket,status",
      dayUtc);
    const buckets = {};
    for (const bucket of Object.keys(COMMUNITY_ACTION_LIMITS)) {
      const byStatus = Object.fromEntries(records.filter(item => item.bucket === bucket)
        .map(item => [item.status, Number(item.count)]));
      const seeded = bucket === 'follow' ? Number(day.follow_seeded ?? 0)
        : bucket === 'ordinary_comment' ? Number(day.joined_comment_seeded ?? 0) : 0;
      const used = (byStatus.settled ?? 0) + seeded;
      const pending = byStatus.pending ?? 0;
      const started = byStatus.started ?? 0;
      const uncertain = byStatus.uncertain ?? 0;
      const committed = used + pending + started + uncertain;
      const dailyLimit = COMMUNITY_ACTION_LIMITS[bucket];
      buckets[bucket] = {
        bucket, dayUtc, dailyLimit, used, pending, started, uncertain, committed,
        remaining: Math.max(0, dailyLimit - committed)
      };
    }
    return { dayUtc, status: 'ok', available: true, buckets };
  }

  getSharedCommentReplyBudgetSnapshot(now = new Date().toISOString()) {
    isoTime(now, 'shared-comment-budget-time');
    const day = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
    if (!day || day.day_utc !== now.slice(0, 10)) {
      return { status: 'unknown', available: false, reason: 'shared-comment-reply-budget-day-unseeded' };
    }
    const actions = one(this.sql,
      "SELECT " +
      "SUM(CASE WHEN kind IN ('comment','reply','thread') AND status IN ('started','verified','quarantined') AND slot_released=0 THEN 1 ELSE 0 END) AS action_count," +
      "SUM(CASE WHEN kind IN ('comment','reply') AND status IN ('started','verified','quarantined') AND slot_released=0 THEN 1 ELSE 0 END) AS shared_action_count," +
      "SUM(CASE WHEN kind='thread' AND status IN ('started','verified','quarantined') AND slot_released=0 THEN 1 ELSE 0 END) AS joined_action_count " +
      "FROM rusty_activity_actions WHERE day_utc=?",
      day.day_utc);
    const unclaimed = one(this.sql,
      "SELECT " +
      "SUM(CASE WHEN reservation.bucket='ordinary_comment' AND reservation.status IN ('pending','started','uncertain','settled') " +
      "AND NOT EXISTS (SELECT 1 FROM rusty_activity_actions AS action WHERE action.action_id=reservation.job_id " +
      "AND action.day_utc=reservation.day_utc AND action.kind='thread' " +
      "AND action.status IN ('started','verified','quarantined')) THEN 1 ELSE 0 END) AS joined_unclaimed," +
      "SUM(CASE WHEN reservation.bucket='ordinary_comment' AND reservation.status='pending' " +
      "AND NOT EXISTS (SELECT 1 FROM rusty_activity_actions AS action WHERE action.action_id=reservation.job_id " +
      "AND action.day_utc=reservation.day_utc AND action.kind='thread' " +
      "AND action.status IN ('started','verified','quarantined')) THEN 1 ELSE 0 END) AS joined_pending," +
      "SUM(CASE WHEN reservation.bucket='ordinary_comment' AND reservation.status='uncertain' " +
      "AND NOT EXISTS (SELECT 1 FROM rusty_activity_actions AS action WHERE action.action_id=reservation.job_id " +
      "AND action.day_utc=reservation.day_utc AND action.kind='thread' " +
      "AND action.status IN ('started','verified','quarantined')) THEN 1 ELSE 0 END) AS joined_uncertain " +
      "FROM rusty_activity_community_reservations AS reservation WHERE reservation.day_utc=?",
      day.day_utc);
    const seeded = Number(day.comment_reply_seeded);
    const sharedCommitted = seeded + Number(actions?.shared_action_count ?? 0);
    const joinedCommitted = Number(day.joined_comment_seeded ?? 0) +
      Number(actions?.joined_action_count ?? 0) + Number(unclaimed?.joined_unclaimed ?? 0);
    const committed = sharedCommitted + joinedCommitted;
    const sharedPending = 0;
    const sharedUncertain = 0;
    const joinedPending = Number(unclaimed?.joined_pending ?? 0);
    const joinedUncertain = Number(unclaimed?.joined_uncertain ?? 0);
    const limit = COMMUNITY_ACTION_LIMITS.ordinary_comment;
    if (![seeded, sharedCommitted, joinedCommitted, committed, joinedPending, joinedUncertain]
      .every(value => Number.isSafeInteger(value) && value >= 0) || committed > Number.MAX_SAFE_INTEGER) {
      return { status: 'unknown', available: false, reason: 'shared-comment-reply-budget-snapshot-invalid' };
    }
    return {
      status: 'ok', available: true, dayUtc: day.day_utc, snapshotAt: now, limit, committed,
      sharedCommitted, joinedCommitted,
      profileACommitted: committed, profileBCommitted: committed, profileUnknownCommitted: committed,
      sharedUsed: sharedCommitted, sharedPending, sharedUncertain,
      joinedUsed: joinedCommitted - joinedPending - joinedUncertain,
      joinedPending, joinedUncertain
    };
  }

  getBudgetSnapshot(bucket, now = new Date().toISOString()) {
    if (bucket !== 'commentReplyAttempts') {
      return { status: 'unknown', reason: 'activity-control-budget-bucket-unsupported', committed: null };
    }
    const combined = this.getSharedCommentReplyBudgetSnapshot(now);
    if (combined.status !== 'ok') return combined;
    return {
      status: 'ok', bucket, committed: combined.sharedCommitted,
      used: combined.sharedUsed, pending: combined.sharedPending, uncertain: combined.sharedUncertain
    };
  }

  reserveCommunityAction(input) {
    const request = validateCommunityActionReservation(input);
    const jobId = requiredString(input?.jobId, 'community-reservation-job-id', 200);
    return this.storage.transactionSync(() => {
      const day = one(this.sql, 'SELECT day_utc FROM rusty_activity_day WHERE singleton=1');
      if (!day || day.day_utc !== request.dayUtc) return { ok: false, reason: 'community-action-ledger-unseeded-or-stale' };
      const ownerJob = this.getJob(jobId);
      if (!ownerJob) throw new Error('community-action-reservation-owner-job-not-found');
      const expectedKey = `${ownerJob.idempotencyKey}:community:${request.dayUtc}:${ownerJob.nextAttemptAt ?? 'first-attempt'}`;
      if (ownerJob.kind !== request.actionType ||
          ownerJob.payload?.communityReservationKey !== request.idempotencyKey ||
          expectedKey !== request.idempotencyKey) {
        throw new Error('community-action-reservation-owner-key-mismatch');
      }
      const ownerIntentRecord = this._getNotificationState('action_intent', jobId);
      const ownerIntent = ownerIntentRecord?.intent ?? null;
      if (!ownerIntentRecord || ownerIntentRecord.jobId !== jobId ||
          !ownerIntent || ownerIntent.id !== jobId ||
          ownerIntent.idempotencyKey !== ownerJob.idempotencyKey ||
          ownerIntent.kind !== ownerJob.kind ||
          ownerIntent.sourceId !== ownerJob.sourceId) {
        throw new Error('community-action-reservation-owner-intent-mismatch');
      }
      const existing = this.getCommunityActionReservation(request.idempotencyKey);
      if (existing) {
        if (existing.actionType !== request.actionType || existing.dayUtc !== request.dayUtc ||
            (existing.jobId != null && existing.jobId !== jobId) ||
            (!existing.seeded && existing.jobId !== jobId)) {
          throw new Error('community-action-reservation-idempotency-conflict');
        }
        if (existing.status === 'released') throw new Error('released-reservation-requires-new-attempt-key');
        return { ok: true, reservation: existing, reused: true };
      }
      let committed;
      if (request.bucket === 'ordinary_comment') {
        const snapshot = this.getSharedCommentReplyBudgetSnapshot(request.createdAt);
        if (snapshot.status !== 'ok') return { ok: false, reason: 'shared-comment-reply-budget-unavailable' };
        committed = snapshot.committed;
      } else {
        const snapshot = this.getCommunityActionBudgetSnapshot(request.createdAt);
        if (snapshot.status !== 'ok' || !snapshot.available) return { ok: false, reason: 'community-action-ledger-unseeded-or-stale' };
        committed = snapshot.buckets.follow.committed;
      }
      if (committed >= request.dailyLimit) return { ok: false, reason: request.bucket === 'ordinary_comment' ? 'shared-daily-limit-reached' : 'daily-limit-reached', bucket: request.bucket, dayUtc: request.dayUtc, limit: request.dailyLimit, committed, remaining: Math.max(0, request.dailyLimit - committed) };
      this.sql.exec(
        "INSERT INTO rusty_activity_community_reservations(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at,job_id) " +
        "VALUES(?,?,?,?,1,'pending',?,?,NULL,?)",
        request.idempotencyKey, request.dayUtc, request.bucket, request.actionType, request.createdAt, request.createdAt, jobId
      );
      const reservation = this.getCommunityActionReservation(request.idempotencyKey);
      if (!reservation || reservation.status !== 'pending' || reservation.jobId !== jobId) {
        throw new Error('community-action-reservation-insert-not-confirmed');
      }
      return { ok: true, reservation, reused: false };
    });
  }

  markCommunityActionUncertain(idempotencyKey, now = new Date().toISOString()) {
    requiredString(idempotencyKey, 'community-reservation-key', 256);
    isoTime(now, 'community-reservation-time');
    return this.storage.transactionSync(() => {
      const existing = this.getCommunityActionReservation(idempotencyKey);
      if (!existing) throw new Error('community action reservation not found');
      if (existing.status === 'uncertain') return existing;
      if (!['pending', 'started'].includes(existing.status)) throw new Error('only pending or started community action reservations can become uncertain');
      this.sql.exec(
        "UPDATE rusty_activity_community_reservations SET status='uncertain',updated_at=? WHERE idempotency_key=? AND status IN ('pending','started')",
        now, idempotencyKey
      );
      const saved = this.getCommunityActionReservation(idempotencyKey);
      if (saved?.status !== 'uncertain') throw new Error('community action uncertainty was not confirmed');
      return saved;
    });
  }

  settleCommunityAction(idempotencyKey, { now = new Date().toISOString(), verifiedVisible } = {}) {
    validateCommunityActionSettlement(verifiedVisible);
    requiredString(idempotencyKey, 'community-reservation-key', 256);
    isoTime(now, 'community-reservation-time');
    return this.storage.transactionSync(() => {
      const existing = this.getCommunityActionReservation(idempotencyKey);
      if (!existing) throw new Error('community action reservation not found');
      if (existing.status === 'settled') return existing;
      if (!['pending', 'started', 'uncertain'].includes(existing.status)) throw new Error('community action reservation is not open');
      this.sql.exec(
        "UPDATE rusty_activity_community_reservations SET status='settled',updated_at=?,settled_at=? WHERE idempotency_key=? AND status IN ('pending','started','uncertain')",
        now, now, idempotencyKey
      );
      const saved = this.getCommunityActionReservation(idempotencyKey);
      if (saved?.status !== 'settled') throw new Error('community action settlement was not confirmed');
      return saved;
    });
  }

  releaseCommunityAction(idempotencyKey, { now = new Date().toISOString(), verifiedNotVisible, transportOutcome } = {}) {
    validateCommunityActionRelease(verifiedNotVisible);
    if (!['not-sent', 'rejected'].includes(transportOutcome)) throw new Error('community-reservation-release-requires-confirmed-unsent-or-rejected-transport');
    requiredString(idempotencyKey, 'community-reservation-key', 256);
    isoTime(now, 'community-reservation-time');
    return this.storage.transactionSync(() => {
      const existing = this.getCommunityActionReservation(idempotencyKey);
      if (!existing) throw new Error('community action reservation not found');
      if (existing.status === 'released') return existing;
      if (existing.actionType === 'thread-participation') {
        if (!existing.jobId) throw new Error('community-reservation-owner-unavailable');
        const linkedAction = one(this.sql,
          "SELECT status FROM rusty_activity_actions WHERE action_id=? AND day_utc=? AND kind='thread'",
          existing.jobId, existing.dayUtc);
        if (linkedAction && ['started', 'verified', 'quarantined'].includes(linkedAction.status)) {
          throw new Error('claimed-community-reservation-cannot-be-released');
        }
      }
      if (!['pending', 'uncertain'].includes(existing.status)) throw new Error('community action reservation is not open');
      this.sql.exec(
        "UPDATE rusty_activity_community_reservations SET status='released',updated_at=? WHERE idempotency_key=? AND status IN ('pending','uncertain')",
        now, idempotencyKey
      );
      const saved = this.getCommunityActionReservation(idempotencyKey);
      if (saved?.status !== 'released') throw new Error('community action release was not confirmed');
      return saved;
    });
  }

  saveIntent(intent) {
    this._assertNotificationStateDay();
    if (!intent || typeof intent !== 'object' || Array.isArray(intent)) {
      throw new Error('invalid-public-action-intent');
    }
    const id = requiredString(intent.id, 'public-action-intent-id', 200);
    const existing = this._getNotificationState('action_intent', id);
    if (existing) {
      const saved = existing.intent;
      if (saved.idempotencyKey !== intent.idempotencyKey || saved.kind !== intent.kind ||
          saved.sourceId !== intent.sourceId || (saved.workProfile ?? null) !== (intent.workProfile ?? null) ||
          !sameJsonValue(saved.payload, intent.payload)) {
        throw new Error('public action intent ID conflict');
      }
      const previousOutcome = this.getPublicOutcome(id);
      if (previousOutcome) {
        return previousOutcome.resolution?.state === 'not-visible' &&
          previousOutcome.resolution.retryable === true;
      }
      const ownerJob = this.getJob(id);
      return ['queued', 'deferred'].includes(ownerJob?.state);
    }
    this.savePublicActionIntent(intent, id, 1);
    return true;
  }

  recordOutcome(outcome) {
    if (!outcome || typeof outcome !== 'object' || Array.isArray(outcome)) {
      throw new Error('invalid-public-action-outcome');
    }
    const actionId = requiredString(outcome.actionId, 'public-action-outcome-action-id', 200);
    this.recordPublicOutcome(actionId, outcome);
    return true;
  }

  listAiReservations(dayUtc) {
    if (!validDay(dayUtc)) throw new Error('invalid-ai-reservation-ledger-day');
    const records = rows(this.sql,
      'SELECT reservation_id,day_utc,bucket,estimated_neurons,actual_neurons,purpose,reserved_at,settled_at,usage_source,status,provider,provider_model ' +
      'FROM rusty_activity_ai_reservations WHERE day_utc=? ORDER BY reserved_at,reservation_id LIMIT 190',
      dayUtc);
    if (records.length > 189) throw new Error('ai-reservation-ledger-overflow');
    return records.map(record => Object.freeze({
      reservationId: record.reservation_id,
      dayUtc: record.day_utc,
      bucket: record.bucket,
      reservedNeurons: record.estimated_neurons,
      actualNeurons: record.actual_neurons,
      purpose: record.purpose,
      reservedAt: record.reserved_at,
      settledAt: record.settled_at,
      usageSource: record.usage_source,
      status: record.status,
      provider: record.provider ?? null,
      providerModel: record.provider_model ?? null
    }));
  }

  getAiQuotaLock(dayUtc) {
    const budget = one(this.sql, 'SELECT day_utc,quota_lock_json FROM rusty_activity_ai_budget WHERE day_utc=?', dayUtc);
    if (!budget || budget.day_utc !== dayUtc || !budget.quota_lock_json) return null;
    return JSON.parse(budget.quota_lock_json);
  }

  saveAiQuotaLock(lock) {
    if (!lock || typeof lock !== 'object' || !validDay(lock.dayUtc)) throw new Error('invalid-ai-quota-lock');
    const lockedAtMs = isoTime(lock.lockedAt, 'ai-quota-locked-at');
    const resetAtMs = isoTime(lock.resetAt, 'ai-quota-reset-at');
    if (lock.resetAt !== new Date(Date.parse(lock.dayUtc + 'T00:00:00.000Z') + 86_400_000).toISOString() ||
        lockedAtMs < Date.parse(lock.dayUtc + 'T00:00:00.000Z') || lockedAtMs >= resetAtMs ||
        typeof lock.reason !== 'string' || !lock.reason || lock.reason.length > 100) throw new Error('invalid-ai-quota-lock');
    const budget = one(this.sql, 'SELECT day_utc,quota_lock_json FROM rusty_activity_ai_budget WHERE day_utc=?', lock.dayUtc);
    if (!budget || budget.day_utc !== lock.dayUtc) throw new Error('ai-quota-lock-day-not-seeded');
    if (!budget.quota_lock_json) {
      this.sql.exec('UPDATE rusty_activity_ai_budget SET quota_lock_json=? WHERE day_utc=?', JSON.stringify({
        dayUtc: lock.dayUtc, lockedAt: lock.lockedAt, resetAt: lock.resetAt,
        reason: lock.reason, model: typeof lock.model === 'string' ? lock.model.slice(0, 120) : null
      }), lock.dayUtc);
    }
    return { saved: true, duplicate: Boolean(budget.quota_lock_json) };
  }

  listRecentPublicComments(limit = 10) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 10) throw new Error('invalid-public-comment-history-limit');
    const records = rows(this.sql,
      "SELECT action_id,kind,readback_json,started_at FROM rusty_activity_actions WHERE kind IN ('comment','reply') AND status='verified' AND verified_badge=1 AND readback_json IS NOT NULL ORDER BY started_at DESC LIMIT ?",
      limit);
    return records.flatMap(record => {
      let proof;
      try { proof = JSON.parse(record.readback_json); } catch { return []; }
      const publicText = typeof proof.publicText === 'string' ? proof.publicText : null;
      if (!publicText || proof.visible !== true) return [];
      return [{
        actionId: record.action_id, createdAt: record.started_at,
        publicText: publicText.slice(0, 320), publicReadback: { visible: true },
        kind: record.kind, submolt: typeof proof.submolt === 'string' ? proof.submolt.slice(0, 80) : '',
        inspirationIds: Array.isArray(proof.inspirationIds) ? proof.inspirationIds.slice(0, 6) : []
      }];
    });
  }



  _assertNotificationStateDay() {
    const day = one(this.sql, 'SELECT day_utc FROM rusty_activity_day WHERE singleton=1');
    if (!day || !validDay(day.day_utc)) throw new Error('activity-day-not-seeded');
    return day.day_utc;
  }

  _getNotificationState(recordType, recordId) {
    const record = one(this.sql,
      'SELECT payload_json FROM rusty_activity_notification_records WHERE record_type=? AND record_id=?',
      recordType, recordId);
    if (!record) return null;
    try { return JSON.parse(record.payload_json); }
    catch { throw new Error('notification-state-payload-corrupt'); }
  }

  _putNotificationState(recordType, recordId, value, {
    state = 'active', createdAt = null, updatedAt = null,
    parentId = null, attemptNumber = null
  } = {}) {
    const timestamp = updatedAt ?? new Date().toISOString();
    const existing = one(this.sql,
      'SELECT created_at FROM rusty_activity_notification_records WHERE record_type=? AND record_id=?',
      recordType, recordId);
    const serialized = JSON.stringify(value);
    if (existing) {
      this.sql.exec(
        'UPDATE rusty_activity_notification_records SET state=?,updated_at=?,parent_id=?,attempt_number=?,payload_json=? WHERE record_type=? AND record_id=?',
        state, timestamp, parentId, attemptNumber, serialized, recordType, recordId);
    } else {
      this.sql.exec(
        'INSERT INTO rusty_activity_notification_records(record_type,record_id,state,created_at,updated_at,parent_id,attempt_number,payload_json) VALUES(?,?,?,?,?,?,?,?)',
        recordType, recordId, state, createdAt ?? timestamp, timestamp, parentId, attemptNumber, serialized);
    }
    return structuredClone(value);
  }

  getResearchRecord(id) {
    this._assertNotificationStateDay();
    const recordId = requiredString(id, 'research-record-id', 200);
    const record = this._getNotificationState('research_record', recordId);
    return record ? structuredClone(record) : null;
  }

  saveResearchRecord(record) {
    this._assertNotificationStateDay();
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        JSON.stringify(record).length > 32_768 || containsSensitiveField(record)) {
      throw new Error('invalid-research-record');
    }
    const id = requiredString(record.id, 'research-record-id', 200);
    requiredString(record.kind, 'research-record-kind', 100);
    const lane = record.lane ?? 'moltbook';
    requiredString(lane, 'research-record-lane', 100);
    if (record.subjectId !== undefined && record.subjectId !== null) {
      requiredString(record.subjectId, 'research-record-subject-id', 200);
    }
    isoTime(record.createdAt, 'research-record-created-at');
    return this.storage.transactionSync(() => {
      const timestamp = new Date().toISOString();
      const stored = { ...structuredClone(record), lane, updatedAt: timestamp };
      this._putNotificationState('research_record', id, stored, {
        state: 'saved',
        createdAt: record.createdAt,
        updatedAt: timestamp
      });
      return structuredClone(this._getNotificationState('research_record', id));
    });
  }

  listResearchRecords(options = {}) {
    this._assertNotificationStateDay();
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new Error('invalid-research-record-list-options');
    }
    const kind = options.kind == null ? null : requiredString(options.kind, 'research-record-kind', 100);
    const limit = options.limit ?? 100;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new Error('invalid-research-record-list-limit');
    }
    const selected = kind === null
      ? rows(this.sql,
        "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='research_record' ORDER BY created_at DESC, record_id DESC LIMIT ?",
        limit)
      : rows(this.sql,
        "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='research_record' AND json_extract(payload_json,'$.kind')=? ORDER BY created_at DESC, record_id DESC LIMIT ?",
        kind, limit);
    return selected.map(row => {
      try { return JSON.parse(row.payload_json); }
      catch { throw new Error('research-record-payload-corrupt'); }
    });
  }

  getNotificationPageCursor() {
    this._assertNotificationStateDay();
    const value = this._getNotificationState('notification_page_cursor', 'singleton');
    return typeof value?.cursor === 'string' && value.cursor.trim() ? value.cursor : null;
  }

  setNotificationPageCursor(cursor, options = {}) {
    this._assertNotificationStateDay();
    if (cursor !== null && (typeof cursor !== 'string' || !cursor.trim() ||
        cursor.length > 512 || /[\u0000-\u001f]/u.test(cursor))) {
      throw new Error('invalid-notification-page-cursor');
    }
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new Error('invalid-notification-page-cursor-options');
    }
    if (Object.hasOwn(options, 'expectedCursor') &&
        options.expectedCursor !== null &&
        (typeof options.expectedCursor !== 'string' || !options.expectedCursor.trim() ||
         options.expectedCursor.length > 512 || /[\u0000-\u001f]/u.test(options.expectedCursor))) {
      throw new Error('invalid-notification-page-expected-cursor');
    }
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('notification_page_cursor', 'singleton');
      if (Object.hasOwn(options, 'expectedCursor') &&
          (existing?.cursor ?? null) !== options.expectedCursor) return false;
      const value = { cursor, updatedAt: new Date().toISOString() };
      return this._putNotificationState('notification_page_cursor', 'singleton', value);
    });
  }

  getNotificationScanCursor() {
    this._assertNotificationStateDay();
    return this._getNotificationState('notification_scan_cursor', 'singleton');
  }

  setNotificationScanCursor(postId, { pageCursor = null, pagePostIds = [] } = {}) {
    this._assertNotificationStateDay();
    if (postId !== null && (typeof postId !== 'string' || !postId.trim() ||
        postId.length > 160 || /[\u0000-\u001f]/u.test(postId))) {
      throw new Error('invalid-notification-scan-post-id');
    }
    if (pageCursor !== null && (typeof pageCursor !== 'string' || pageCursor.length > 512 ||
        /[\u0000-\u001f]/u.test(pageCursor))) {
      throw new Error('invalid-notification-scan-page-cursor');
    }
    if (!Array.isArray(pagePostIds) || pagePostIds.length > 100 ||
        pagePostIds.some(id => typeof id !== 'string' || !id.trim() || id.length > 160 ||
          /[\u0000-\u001f]/u.test(id))) {
      throw new Error('invalid-notification-scan-page-post-ids');
    }
    const normalizedIds = [...new Set(pagePostIds.map(id => id.trim()))];
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('notification_scan_cursor', 'singleton');
      if (existing && (existing.pageCursor ?? null) === pageCursor &&
          Array.isArray(existing.pagePostIds) && existing.pagePostIds.length > 0) {
        const prefixMatches = existing.pagePostIds.length <= normalizedIds.length &&
          existing.pagePostIds.every((id, index) => normalizedIds[index] === id);
        if (!prefixMatches) throw new Error('notification-page-post-inventory-conflict');
      }
      const value = {
        postId: postId === null ? null : postId.trim(),
        pageCursor,
        pagePostIds: normalizedIds,
        updatedAt: new Date().toISOString()
      };
      return this._putNotificationState('notification_scan_cursor', 'singleton', value);
    });
  }

  setNotificationContinuationCheckpoint(input = {}) {
    this._assertNotificationStateDay();
    const { pageCursor, scanCursor, expectedPageCursor } = input;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new Error('invalid-notification-continuation-checkpoint');
    }
    for (const [field, value] of [['page cursor', pageCursor], ['scan cursor', scanCursor]]) {
      if (value !== null && (typeof value !== 'string' || !value.trim() ||
          value.length > 512 || /[\u0000-\u001f]/u.test(value))) {
        throw new Error('invalid-notification-' + field.replace(/ /gu, '-') );
      }
    }
    if (Object.hasOwn(input, 'expectedPageCursor') &&
        expectedPageCursor !== null && (typeof expectedPageCursor !== 'string' ||
          !expectedPageCursor.trim() || expectedPageCursor.length > 512 ||
          /[\u0000-\u001f]/u.test(expectedPageCursor))) {
      throw new Error('invalid-notification-expected-page-cursor');
    }
    return this.storage.transactionSync(() => {
      const current = this._getNotificationState('notification_page_cursor', 'singleton');
      if (Object.hasOwn(input, 'expectedPageCursor') &&
          (current?.cursor ?? null) !== expectedPageCursor) return false;
      const timestamp = new Date().toISOString();
      this._putNotificationState('notification_page_cursor', 'singleton', {
        cursor: pageCursor, updatedAt: timestamp
      }, { updatedAt: timestamp });
      this._putNotificationState('notification_scan_cursor', 'singleton', {
        postId: scanCursor, pageCursor: null, pagePostIds: [], updatedAt: timestamp
      }, { updatedAt: timestamp });
      return { pageCursor, scanCursor, updatedAt: timestamp };
    });
  }

  getNotificationCommentPageState(postId) {
    this._assertNotificationStateDay();
    requiredString(postId, 'notification-comment-page-post-id', 160);
    return this._getNotificationState('notification_comment_page_cursor', postId);
  }

  getNotificationCommentPageStates(postIds) {
    this._assertNotificationStateDay();
    if (!Array.isArray(postIds) || postIds.length > 500) throw new Error('invalid-notification-comment-page-post-ids');
    const unique = [...new Set(postIds.map(id => requiredString(id, 'notification-comment-page-post-id', 160)))];
    return unique.flatMap(postId => {
      const state = this._getNotificationState('notification_comment_page_cursor', postId);
      return state ? [{ postId, ...state }] : [];
    });
  }

  listPendingNotificationCommentPageStates(limit = 100) {
    this._assertNotificationStateDay();
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 500) {
      throw new Error('invalid-notification-comment-page-state-limit');
    }
    return rows(this.sql,
      "SELECT record_id,payload_json FROM rusty_activity_notification_records WHERE record_type='notification_comment_page_cursor' AND json_extract(payload_json,'$.retry')=1 ORDER BY updated_at ASC,record_id ASC LIMIT ?",
      limit).map(record => {
        let value;
        try { value = JSON.parse(record.payload_json); }
        catch { throw new Error('notification-state-payload-corrupt'); }
        return { postId: record.record_id, ...value };
      });
  }

  setNotificationCommentPageState(postId, state) {
    this._assertNotificationStateDay();
    requiredString(postId, 'notification-comment-page-post-id', 160);
    return this.storage.transactionSync(() => {
      if (state === null) {
        this.sql.exec(
          "DELETE FROM rusty_activity_notification_records WHERE record_type='notification_comment_page_cursor' AND record_id=?",
          postId);
        return true;
      }
      if (!state || typeof state !== 'object' || Array.isArray(state)) {
        throw new Error('invalid-notification-comment-page-state');
      }
      const previous = this._getNotificationState('notification_comment_page_cursor', postId) ?? {};
      const choose = (key, fallback) => state[key] !== undefined ? state[key] :
        previous[key] !== undefined ? previous[key] : fallback;
      const normalizeIds = (raw, maximum, maximumLength) => {
        if (!Array.isArray(raw) || raw.length > maximum ||
            raw.some(value => typeof value !== 'string' || !value.trim() ||
              value.length > maximumLength || /[\u0000-\u001f]/u.test(value))) {
          throw new Error('invalid-notification-comment-page-id-list');
        }
        return [...new Set(raw.map(value => value.trim()))].slice(-maximum);
      };
      const cursor = choose('cursor', null);
      const nextCursor = choose('nextCursor', null);
      for (const value of [cursor, nextCursor]) {
        if (value !== null && (typeof value !== 'string' || !value.trim() ||
            value.length > 512 || /[\u0000-\u001f]/u.test(value))) {
          throw new Error('invalid-notification-comment-page-cursor');
        }
      }
      const pageLimit = choose('limit', 100);
      if (!Number.isSafeInteger(pageLimit) || pageLimit < 1 || pageLimit > 200) {
        throw new Error('invalid-notification-comment-page-limit');
      }
      const flags = {
        hasMoreSelected: choose('hasMoreSelected', false),
        hasMorePages: choose('hasMorePages', false),
        retry: choose('retry', false),
        readFailed: choose('readFailed', false)
      };
      if (Object.values(flags).some(value => typeof value !== 'boolean')) {
        throw new Error('invalid-notification-comment-page-flags');
      }
      const value = {
        cursor, limit: pageLimit,
        processedCommentIds: normalizeIds(choose('processedCommentIds', []), 500, 160),
        pendingCommentIds: normalizeIds(choose('pendingCommentIds', []), 100, 160),
        nextCursor, ...flags, updatedAt: new Date().toISOString()
      };
      return this._putNotificationState('notification_comment_page_cursor', postId, value);
    });
  }



  getNotificationDraftPacing() {
    this._assertNotificationStateDay();
    return this._getNotificationState('notification_draft_pacing', 'singleton');
  }

  setNotificationDraftPacing(value) {
    this._assertNotificationStateDay();
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('notification draft pacing is required');
    }
    const lastDraftAt = value.lastDraftAt;
    const nextDraftAt = value.nextDraftAt;
    const lastDraftMs = isoTime(lastDraftAt, 'notification-draft-last-at');
    const nextDraftMs = isoTime(nextDraftAt, 'notification-draft-next-at');
    if (nextDraftMs <= lastDraftMs) throw new Error('nextDraftAt must follow lastDraftAt');
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('notification_draft_pacing', 'singleton');
      if (existing && Date.parse(existing.lastDraftAt) >= lastDraftMs) {
        return { ...structuredClone(existing), reserved: false };
      }
      const timestamp = new Date().toISOString();
      const stored = { lastDraftAt, nextDraftAt, updatedAt: timestamp };
      this._putNotificationState('notification_draft_pacing', 'singleton', stored, {
        state: 'active', createdAt: existing?.updatedAt ?? timestamp, updatedAt: timestamp
      });
      const saved = this._getNotificationState('notification_draft_pacing', 'singleton');
      if (!saved || saved.lastDraftAt !== lastDraftAt || saved.nextDraftAt !== nextDraftAt) {
        throw new Error('notification-draft-pacing-readback-mismatch');
      }
      return { ...structuredClone(saved), reserved: true };
    });
  }

  releaseNotificationDraftPacing(value) {
    this._assertNotificationStateDay();
    const lastDraftAt = typeof value === 'string' ? value : value?.lastDraftAt;
    isoTime(lastDraftAt, 'notification-draft-last-at');
    return this.storage.transactionSync(() => {
      const result = this.sql.exec(
        "DELETE FROM rusty_activity_notification_records WHERE record_type='notification_draft_pacing' AND record_id='singleton' AND json_extract(payload_json,'$.lastDraftAt')=?",
        lastDraftAt
      );
      return Number(result?.rowsWritten ?? result?.changes ?? 0) === 1;
    });
  }

  saveJob(job) {
    this._assertNotificationStateDay();
    if (!job || typeof job !== 'object' || Array.isArray(job)) throw new Error('invalid-job');
    const id = requiredString(job.id, 'job-id', 200);
    const key = requiredString(job.idempotencyKey, 'job-idempotency-key', 256);
    if (JSON.stringify(job).length > 32_768 || containsSensitiveField(job)) throw new Error('invalid-job-record');
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('job', id);
      if (existing) {
        if (JSON.stringify(existing) !== JSON.stringify(job)) throw new Error('job-id-conflict');
        return structuredClone(existing);
      }
      const duplicate = rows(this.sql,
        "SELECT record_id,payload_json FROM rusty_activity_notification_records WHERE record_type='job' AND json_extract(payload_json,'$.idempotencyKey')=? LIMIT 1",
        key)[0];
      if (duplicate) {
        const previous = JSON.parse(duplicate.payload_json);
        if (JSON.stringify({ ...previous, id: null }) !== JSON.stringify({ ...job, id: null })) {
          throw new Error('job-idempotency-conflict');
        }
        return structuredClone(previous);
      }
      this._putNotificationState('job', id, structuredClone(job), {
        state: job.state ?? 'queued', createdAt: job.createdAt ?? new Date().toISOString()
      });
      return structuredClone(this._getNotificationState('job', id));
    });
  }

  getJob(jobId) {
    this._assertNotificationStateDay();
    return this._getNotificationState('job', requiredString(jobId, 'job-id', 200));
  }


  listOutstandingJobs(limit = 500) {
    this._assertNotificationStateDay();
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 2000) {
      throw new Error('invalid-outstanding-job-limit');
    }
    return rows(this.sql,
      "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='job' AND state IN ('queued','deferred','running','held') ORDER BY CAST(json_extract(payload_json,'$.priority') AS INTEGER) ASC,COALESCE(json_extract(payload_json,'$.scheduledAt'),created_at) ASC,record_id ASC LIMIT ?",
      limit).map(record => {
        try { return JSON.parse(record.payload_json); }
        catch { throw new Error('notification-job-payload-corrupt'); }
      });
  }

  getHeartbeatLeaseState() {
    this._assertNotificationStateDay();
    return this._getNotificationState('heartbeat_state', 'singleton') ?? {
      activeRun: null, recoveryAlarm: null, nextHeartbeatAt: null, lastRun: null, holds: []
    };
  }

  acquireHeartbeatLease(runId, at, leaseMs) {
    this._assertNotificationStateDay();
    const id = requiredString(runId, 'heartbeat-run-id', 200);
    const timestamp = isoTime(at, 'heartbeat-lease-at');
    if (!Number.isFinite(leaseMs) || leaseMs <= 0) {
      throw new Error('heartbeat-lease-duration-invalid');
    }
    const expiryMs = timestamp + leaseMs;
    if (!Number.isFinite(expiryMs)) throw new Error('heartbeat-lease-expiry-invalid');
    const expiry = new Date(expiryMs).toISOString();
    return this.storage.transactionSync(() => {
      let state = this._getNotificationState('heartbeat_state', 'singleton');
      if (state?.activeRun) {
        const activeExpiry = isoTime(state.activeRun.leaseExpiresAt, 'heartbeat-active-lease-expiry');
        if (activeExpiry > timestamp) {
          return {
            acquired: false, reason: 'heartbeat-already-running',
            retryAt: state.activeRun.leaseExpiresAt
          };
        }
        return {
          acquired: false, reason: 'stale-run-requires-inspection',
          retryAt: at
        };
      }
      state ??= { activeRun: null, recoveryAlarm: null, nextHeartbeatAt: null, lastRun: null, holds: [] };
      const updated = {
        ...structuredClone(state),
        activeRun: { runId: id, startedAt: at, leaseExpiresAt: expiry },
        recoveryAlarm: expiry
      };
      this._putNotificationState('heartbeat_state', 'singleton', updated, {
        state: 'active',
        createdAt: state.createdAt ?? timestamp,
        updatedAt: at
      });
      const saved = this._getNotificationState('heartbeat_state', 'singleton');
      if (saved?.activeRun?.runId !== id || saved.activeRun.leaseExpiresAt !== expiry) {
        throw new Error('heartbeat-lease-acquire-readback-mismatch');
      }
      return { acquired: true, runId: id, leaseExpiresAt: expiry };
    });
  }

  completeHeartbeat(runId, at, outcome, nextHeartbeatAt, statePatch = {}) {
    this._assertNotificationStateDay();
    const id = requiredString(runId, 'heartbeat-run-id', 200);
    const timestamp = isoTime(at, 'heartbeat-completion-at');
    if (!outcome || typeof outcome !== 'object' || Array.isArray(outcome) ||
        !['completed', 'failed', 'partial'].includes(outcome.status)) {
      throw new Error('heartbeat-outcome-invalid');
    }
    if (!statePatch || typeof statePatch !== 'object' || Array.isArray(statePatch)) {
      throw new Error('heartbeat-state-patch-invalid');
    }
    const next = nextHeartbeatAt ? new Date(isoTime(nextHeartbeatAt, 'next-heartbeat-at')).toISOString() : null;
    return this.storage.transactionSync(() => {
      const state = this._getNotificationState('heartbeat_state', 'singleton');
      if (!state?.activeRun || state.activeRun.runId !== id) {
        throw new Error('heartbeat-lease-owner-changed');
      }
      const updated = {
        ...structuredClone(state),
        ...structuredClone(statePatch),
        lastRun: {
          runId: id, status: outcome.status, finishedAt: at, reason: outcome.reason ?? null
        },
        activeRun: null,
        nextHeartbeatAt: next ?? state.nextHeartbeatAt ?? null,
        recoveryAlarm: next ?? state.nextHeartbeatAt ?? null
      };
      if (Object.hasOwn(statePatch, 'notificationReplyDailyLimitHold') &&
          statePatch.notificationReplyDailyLimitHold === null) {
        delete updated.notificationReplyDailyLimitHold;
      }
      this._putNotificationState('heartbeat_state', 'singleton', updated, {
        state: 'completed', createdAt: state.createdAt ?? at, updatedAt: at
      });
      const saved = this._getNotificationState('heartbeat_state', 'singleton');
      if (saved?.activeRun !== null || saved?.lastRun?.runId !== id ||
          saved?.lastRun?.finishedAt !== at) {
        throw new Error('heartbeat-lease-completion-readback-mismatch');
      }
      return structuredClone(saved.lastRun);
    });
  }

  inspectStaleRun(at) {
    this._assertNotificationStateDay();
    const timestamp = at;
    const timestampMs = isoTime(timestamp, 'stale-run-inspection-at');
    const state = this._getNotificationState('heartbeat_state', 'singleton');
    if (!state?.activeRun) return { status: 'no-active-run', inspectedAt: timestamp };
    const runStartedAt = state.activeRun.startedAt;
    const runStartedMs = isoTime(runStartedAt, 'active-run-started-at');
    const leaseExpiresAt = state.activeRun.leaseExpiresAt;
    const leaseExpiresAtMs = isoTime(leaseExpiresAt, 'active-run-lease-expires-at');
    if (leaseExpiresAtMs > timestampMs) {
      return {
        status: 'running', runId: state.activeRun.runId,
        leaseExpiresAt, inspectedAt: timestamp
      };
    }

    const runningRows = rows(this.sql,
      "SELECT record_id,payload_json FROM rusty_activity_notification_records " +
      "WHERE record_type='job' AND state='running' ORDER BY created_at ASC,record_id ASC LIMIT 2001");
    const pendingAiReservations = rows(this.sql,
      "SELECT reservation_id,day_utc,bucket,estimated_neurons,purpose,reserved_at,status " +
      "FROM rusty_activity_ai_reservations WHERE status='pending' " +
      "ORDER BY reserved_at ASC,reservation_id ASC LIMIT 2001");
    const pendingPublicActions = rows(this.sql,
      "SELECT action_id,day_utc,profile,kind,target_id,status,heartbeat_id,started_at,expires_at " +
      "FROM rusty_activity_actions WHERE status='started' " +
      "ORDER BY COALESCE(started_at,expires_at),action_id LIMIT 2001");
    const communityCandidates = rows(this.sql,
      "SELECT reservation.idempotency_key,reservation.day_utc,reservation.bucket," +
      "reservation.action_type,reservation.status,reservation.created_at,reservation.updated_at," +
      "job.record_id AS owner_job_id,job.state AS owner_job_state," +
      "job.created_at AS owner_created_at,job.updated_at AS owner_updated_at " +
      "FROM (SELECT idempotency_key,day_utc,bucket,action_type,status,created_at,updated_at " +
      "FROM rusty_activity_community_reservations WHERE status IN ('pending','started','uncertain') " +
      "ORDER BY created_at ASC,idempotency_key ASC LIMIT 2001) AS reservation " +
      "LEFT JOIN rusty_activity_notification_records AS job " +
      "ON job.record_type='job' AND instr(reservation.idempotency_key,':community:')>0 " +
      "AND json_extract(job.payload_json,'$.idempotencyKey')=substr(" +
      "reservation.idempotency_key,1,instr(reservation.idempotency_key,':community:')-1) " +
      "ORDER BY reservation.created_at ASC,reservation.idempotency_key ASC");
    // Keep the ISO string for SQL comparisons and the parsed value for JS fences.
    const relevantToRun = item =>
      Date.parse(item.created_at) >= runStartedMs ||
      Date.parse(item.updated_at) >= runStartedMs ||
      Date.parse(item.owner_created_at ?? '') >= runStartedMs ||
      Date.parse(item.owner_updated_at ?? '') >= runStartedMs ||
      item.owner_job_state === 'running';
    const pendingCommunityReservations = communityCandidates.filter(relevantToRun);
    const communityOwnerJobIds = [...new Set(pendingCommunityReservations
      .map(item => item.owner_job_id).filter(Boolean))];
    const baseOverflowSource = runningRows.length > 2000 ? 'running-jobs'
      : pendingAiReservations.length > 2000 ? 'ai-reservations'
        : communityCandidates.length > 2000 ? 'community-reservations'
          : pendingPublicActions.length > 2000 ? 'public-actions' : null;
    if (baseOverflowSource) {
      return {
        status: 'overflow', runId: state.activeRun.runId,
        startedAt: state.activeRun.startedAt, leaseExpiresAt,
        inspectedAt: timestamp, overflowSource: baseOverflowSource,
        runningJobs: [], actions: [], unresolvedActions: [],
        pendingAiReservations: [], pendingCommunityReservations: [],
        orphanedCommunityReservations: [], pendingPublicActions: [],
        threadReservationPortAvailable: false, safeToReleaseLease: false
      };
    }
    const actionRows = rows(this.sql,
      "SELECT intent.record_id,intent.parent_id,intent.payload_json,intent.created_at," +
      "job.state AS owner_state,outcome.payload_json AS outcome_payload_json," +
      "outcome.updated_at AS outcome_updated_at " +
      "FROM rusty_activity_notification_records AS intent " +
      "LEFT JOIN rusty_activity_notification_records AS job " +
      "ON job.record_type='job' AND job.record_id=intent.parent_id " +
      "LEFT JOIN rusty_activity_notification_records AS outcome " +
      "ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id " +
      "WHERE intent.record_type='action_intent' AND intent.record_id=(" +
      "SELECT latest.record_id FROM rusty_activity_notification_records AS latest " +
      "WHERE latest.record_type='action_intent' AND latest.parent_id=intent.parent_id " +
      "ORDER BY latest.attempt_number DESC,latest.created_at DESC,latest.record_id DESC LIMIT 1) " +
      "AND (intent.created_at>=? OR job.state='running' OR job.updated_at>=? OR " +
      "outcome.updated_at>=? OR job.record_id IN (SELECT value FROM json_each(?))) " +
      "ORDER BY intent.created_at ASC,intent.record_id ASC LIMIT 2001",
      runStartedAt, runStartedAt, runStartedAt, JSON.stringify(communityOwnerJobIds));
    const overflowSource = actionRows.length > 2000 ? 'action-intents' : null;
    if (overflowSource) {
      return {
        status: 'overflow', runId: state.activeRun.runId,
        startedAt: state.activeRun.startedAt, leaseExpiresAt,
        inspectedAt: timestamp, overflowSource,
        runningJobs: [], actions: [], unresolvedActions: [],
        pendingAiReservations: [], pendingCommunityReservations: [],
        orphanedCommunityReservations: [], pendingPublicActions: [],
        threadReservationPortAvailable: false, safeToReleaseLease: false
      };
    }

    const runningJobs = runningRows.map(row => {
      try { return JSON.parse(row.payload_json); }
      catch { throw new Error('stale-running-job-payload-corrupt'); }
    });
    const actions = actionRows.map(row => {
      let record;
      let outcome = null;
      try {
        record = JSON.parse(row.payload_json);
        if (row.outcome_payload_json) outcome = JSON.parse(row.outcome_payload_json);
      } catch {
        throw new Error('stale-action-recovery-payload-corrupt');
      }
      if (!record?.intent || typeof record.intent !== 'object') {
        throw new Error('stale-action-intent-missing');
      }
      const { _history, ...latestOutcome } = outcome ?? {};
      return {
        actionId: row.record_id, jobId: row.parent_id,
        jobState: row.owner_state ?? null,
        intent: structuredClone(record.intent),
        intentCreatedAt: record.savedAt ?? row.created_at,
        resolution: latestOutcome.resolution ?? null,
        publicReadback: latestOutcome.publicReadback ?? null,
        publicReadbackEvidence: latestOutcome.publicReadbackEvidence
          ? structuredClone(latestOutcome.publicReadbackEvidence) : null,
        outcomeRecorded: Boolean(outcome)
      };
    });
    const unresolvedActions = actions.filter(item => {
      const resolutionState = item.resolution?.state;
      if (['visible', 'not-visible'].includes(resolutionState)) return false;
      if (resolutionState === 'uncertain' &&
          ['held', 'completed', 'failed'].includes(item.jobState) &&
          item.publicReadbackEvidence?.staleRecoveryReadback === true) return false;
      return true;
    });
    const orphanedCommunityReservations = pendingCommunityReservations
      .filter(item => !item.owner_job_id ||
        !['held', 'completed', 'failed'].includes(item.owner_job_state))
      .map(({ owner_job_id, owner_job_state, owner_created_at, owner_updated_at, ...reservation }) => reservation);
    const safeToReleaseLease = runningJobs.length === 0 &&
      unresolvedActions.length === 0 &&
      pendingAiReservations.length === 0 &&
      pendingPublicActions.length === 0 &&
      !pendingCommunityReservations.some(reservation => ['pending', 'started'].includes(reservation.status)) &&
      orphanedCommunityReservations.length === 0;
    return {
      status: 'stale', runId: state.activeRun.runId,
      startedAt: state.activeRun.startedAt, leaseExpiresAt,
      inspectedAt: timestamp, runningJobs, actions, unresolvedActions,
      pendingAiReservations, pendingCommunityReservations, orphanedCommunityReservations,
      pendingPublicActions,
      // The reservation ledger is inspected, but thread manifests remain disabled
      // until the exact reservation is atomically consumed by action claim.
      threadReservationPortAvailable: false,
      safeToReleaseLease
    };
  }

  releaseStaleLeaseAfterInspection(runId, at) {
    this._assertNotificationStateDay();
    const id = requiredString(runId, 'stale-heartbeat-run-id', 200);
    const timestamp = at;
    isoTime(timestamp, 'stale-heartbeat-release-at');
    const inspection = this.inspectStaleRun(timestamp);
    if (inspection.status !== 'stale' || inspection.runId !== id) {
      return { released: false, reason: 'stale-run-not-found', inspection };
    }
    if (!inspection.safeToReleaseLease) {
      return { released: false, reason: 'stale-run-has-unresolved-work', inspection };
    }
    const state = this._getNotificationState('heartbeat_state', 'singleton');
    if (!state?.activeRun || state.activeRun.runId !== id) {
      return { released: false, reason: 'stale-run-not-found', inspection };
    }
    const lastRun = this.completeHeartbeat(id, timestamp, {
      status: 'partial', reason: 'stale-run-inspected-no-inflight-work'
    }, state.nextHeartbeatAt ?? null);
    return { released: true, lastRun, inspection };
  }

  listDueJobs(at, limit = 100) {
    this._assertNotificationStateDay();
    const nowMs = isoTime(at, 'due-job-read-at');
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 500) {
      throw new Error('invalid-due-job-limit');
    }
    const candidates = rows(this.sql,
      "SELECT job.payload_json,job.state,job.created_at," +
      "EXISTS(SELECT 1 FROM rusty_activity_notification_records AS intent " +
      "WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id) AS has_action_intent," +
      "EXISTS(SELECT 1 FROM rusty_activity_notification_records AS submission " +
      "WHERE submission.record_type='action_submission' AND submission.parent_id=job.record_id) AS has_submission," +
      "(SELECT intent.record_id FROM rusty_activity_notification_records AS intent " +
      "WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id " +
      "ORDER BY intent.attempt_number DESC, intent.created_at DESC, intent.record_id DESC LIMIT 1) AS latest_intent_id," +
      "(SELECT intent.payload_json FROM rusty_activity_notification_records AS intent " +
      "WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id " +
      "ORDER BY intent.attempt_number DESC, intent.created_at DESC, intent.record_id DESC LIMIT 1) AS latest_intent_payload_json," +
      "(SELECT submission.payload_json FROM rusty_activity_notification_records AS submission " +
      "WHERE submission.record_type='action_submission' AND submission.parent_id=job.record_id " +
      "AND submission.record_id=(SELECT intent.record_id FROM rusty_activity_notification_records AS intent " +
      "WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id " +
      "ORDER BY intent.attempt_number DESC, intent.created_at DESC, intent.record_id DESC LIMIT 1) " +
      "AND submission.state IN ('prepared','started','receipt-saved') LIMIT 1) AS latest_submission_payload_json," +
      "(SELECT outcome.payload_json FROM rusty_activity_notification_records AS outcome " +
      "WHERE outcome.record_type='action_outcome' AND outcome.record_id=(" +
      "SELECT intent.record_id FROM rusty_activity_notification_records AS intent " +
      "WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id " +
      "ORDER BY intent.attempt_number DESC, intent.created_at DESC, intent.record_id DESC LIMIT 1)) AS latest_outcome_payload_json " +
      "FROM rusty_activity_notification_records AS job WHERE job.record_type='job' AND (" +
      "job.state IN ('queued','deferred','running','held') OR " +
      "(job.state='completed' AND json_extract(job.payload_json,'$.kind')='thread-participation')) " +
      "ORDER BY job.created_at ASC,job.record_id ASC LIMIT 5001");
    if (candidates.length > 5000) throw new Error('job-candidate-history-overflow');
    const recoveryReasons = new Set([
      'retrying-readback-only-recovery',
      'reused-reservation-readback-unavailable-or-not-authoritative',
      'reused-reservation-not-visible-after-accepted-or-unknown-transport',
      'community-action-budget-transition-not-confirmed',
      'community-action-outcome-save-not-confirmed',
      'conversation-record-save-not-confirmed',
      'community-action-recovery-could-not-be-confirmed',
      'public-action-outcome-uncertain',
      'public-action-intent-conflict',
      'public-readback-unavailable',
      'public-readback-not-confirmed',
      'comment-visible-verification-pending',
      'public-readback-confirmed-verification-pending',
      'stale-action-public-outcome-could-not-be-confirmed',
      'ai-post-ai-provider-error',
      'ai-post-ai-response-output-limited',
      'ai-post-writing-quality-rejected',
      'scheduled-post-slot-expired'
    ]);
    const due = [];
    for (const row of candidates) {
      let job;
      try { job = JSON.parse(row.payload_json); }
      catch { throw new Error('due-job-payload-corrupt'); }
      if (!job || typeof job !== 'object' || Array.isArray(job)) continue;
      const hasActionIntent = Number(row.has_action_intent) === 1;
      const hasSubmission = Number(row.has_submission) === 1;
      const freshState = ['queued', 'deferred'].includes(row.state);
      // An interrupted public job with a saved intent but no submission marker
      // must re-enter only so the caller can perform GET-only reconciliation.
      // A saved intent is never permission to issue another public POST.
      const interruptedPreparation = row.state === 'running' && hasActionIntent &&
        !hasSubmission && ['post', 'ordinary-comment', 'notification-reply'].includes(job.kind);
      let latestIntentRecord = null;
      let latestSubmission = null;
      let latestOutcome = null;
      try {
        if (row.latest_intent_payload_json) latestIntentRecord = JSON.parse(row.latest_intent_payload_json);
        if (row.latest_submission_payload_json) latestSubmission = JSON.parse(row.latest_submission_payload_json);
        if (row.latest_outcome_payload_json) latestOutcome = JSON.parse(row.latest_outcome_payload_json);
      } catch {
        throw new Error('due-job-action-recovery-payload-corrupt');
      }
      const latestIntent = latestIntentRecord?.intent;
      const uncertainTransport = latestOutcome?.resolution?.state === 'uncertain' &&
        ['accepted', 'timeout', 'unknown-before-recovery'].includes(latestOutcome.transportOutcome);
      // D1's held stale-outcome lane requires the full matching intent,
      // submission and outcome chain before GET-only recovery.
      const heldThreadRecovery = row.state === 'held' &&
        job.reason === 'stale-action-public-outcome-could-not-be-confirmed' &&
        job.kind === 'thread-participation' &&
        typeof row.latest_intent_id === 'string' &&
        row.latest_intent_id === job.id &&
        latestIntent?.id === row.latest_intent_id &&
        latestIntent?.idempotencyKey === job.idempotencyKey &&
        latestIntent?.kind === job.kind &&
        latestSubmission?.idempotencyKey === job.idempotencyKey &&
        latestOutcome?.actionId === row.latest_intent_id &&
        latestOutcome?.idempotencyKey === job.idempotencyKey &&
        uncertainTransport;
      // D1's completed-thread lane is a separate, narrower predicate:
      // latest intent exists and its outcome is uncertain; no submission
      // row is required by the source query. It remains readback-only.
      const completedThreadRecovery = row.state === 'completed' &&
        job.kind === 'thread-participation' &&
        typeof row.latest_intent_id === 'string' &&
        uncertainTransport;
      if (!freshState && !interruptedPreparation &&
          !heldThreadRecovery && !completedThreadRecovery) continue;
      const createdAt = job.createdAt ?? row.created_at;
      const createdMs = isoTime(createdAt, 'due-job-created-at');
      const scheduledMs = job.scheduledAt == null
        ? createdMs : isoTime(job.scheduledAt, 'due-job-scheduled-at');
      const nextAttemptMs = job.nextAttemptAt == null
        ? null : isoTime(job.nextAttemptAt, 'due-job-next-attempt-at');
      if (scheduledMs > nowMs || (nextAttemptMs !== null && nextAttemptMs > nowMs)) continue;
      const kind = job.kind ?? '';
      let freshnessStart = null;
      let freshnessHours = null;
      if (kind === 'notification-reply') {
        freshnessStart = job.payload?.notificationReceivedAt ?? job.scheduledAt ?? createdAt;
        freshnessHours = 72;
      } else if (kind === 'thread-participation' || kind === 'ordinary-comment') {
        freshnessStart = job.scheduledAt ?? createdAt;
        freshnessHours = 24;
      } else if (kind === 'follow-agent') {
        freshnessStart = job.payload?.followingStateObservedAt ?? job.scheduledAt ?? createdAt;
        freshnessHours = 6;
      }
      if (freshnessStart !== null && !heldThreadRecovery && !completedThreadRecovery) {
        const freshnessMs = isoTime(freshnessStart, 'due-job-freshness-start');
        if (freshnessMs + freshnessHours * 60 * 60_000 < nowMs) continue;
      }
      if (!Number.isSafeInteger(job.priority) || job.priority < 0) {
        throw new Error('due-job-priority-invalid');
      }
      if (typeof job.id !== 'string' || !job.id ||
          typeof job.idempotencyKey !== 'string' || !job.idempotencyKey) {
        throw new Error('due-job-identity-invalid');
      }
      due.push({
        job, scheduledMs,
        recovery: interruptedPreparation || hasActionIntent || recoveryReasons.has(job.reason)
      });
    }
    due.sort((left, right) =>
      left.job.priority - right.job.priority ||
      Number(left.recovery) - Number(right.recovery) ||
      left.scheduledMs - right.scheduledMs ||
      left.job.id.localeCompare(right.job.id));
    return due.slice(0, limit).map(({ job }) => structuredClone(job));
  }

  savePublicActionIntent(intent, jobId, attemptNumber) {
    this._assertNotificationStateDay();
    if (!intent || typeof intent !== 'object' || Array.isArray(intent) ||
        JSON.stringify(intent).length > 32_768 || containsSensitiveField(intent)) {
      throw new Error('invalid-public-action-intent');
    }
    const id = requiredString(intent.id, 'public-action-intent-id', 200);
    const key = requiredString(intent.idempotencyKey, 'public-action-intent-idempotency-key', 256);
    const owner = requiredString(jobId, 'public-action-intent-job-id', 200);
    if (!Number.isSafeInteger(attemptNumber) || attemptNumber < 1 || attemptNumber > 1000) {
      throw new Error('invalid-public-action-intent-attempt-number');
    }
    return this.storage.transactionSync(() => {
      if (!this._getNotificationState('job', owner)) {
        throw new Error('public action intent job does not exist');
      }
      const existing = this._getNotificationState('action_intent', id);
      if (existing) {
        if (existing.jobId === owner && existing.attemptNumber === attemptNumber &&
            sameJsonValue(existing.intent, intent)) return structuredClone(existing);
        throw new Error('public action intent ID conflict');
      }
      const duplicate = rows(this.sql,
        "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='action_intent' AND json_extract(payload_json,'$.intent.idempotencyKey')=? LIMIT 1",
        key)[0];
      if (duplicate) {
        let previous;
        try { previous = JSON.parse(duplicate.payload_json); }
        catch { throw new Error('public-action-intent-payload-corrupt'); }
        if (previous.jobId === owner && previous.attemptNumber === attemptNumber &&
            sameJsonValue(previous.intent, intent)) return structuredClone(previous);
        throw new Error('public action intent idempotency conflict');
      }
      const previousRows = rows(this.sql,
        "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='action_intent' AND parent_id=? ORDER BY attempt_number DESC,created_at DESC,record_id DESC LIMIT 1001",
        owner);
      if (previousRows.length > 1000) throw new Error('public-action-intent-history-overflow');
      for (const row of previousRows) {
        let previous;
        try { previous = JSON.parse(row.payload_json); }
        catch { throw new Error('public-action-intent-payload-corrupt'); }
        if (!previous?.intent) throw new Error('public-action-state-intent-missing');
        if ((previous.intent.workProfile ?? null) !== (intent.workProfile ?? null)) {
          throw new Error('public action intent profile ownership conflict');
        }
        if (previous.attemptNumber >= attemptNumber) {
          throw new Error('public action intent attempt number conflict');
        }
        const outcome = this._getNotificationState('action_outcome', previous.intent.id);
        if (outcome?.resolution?.state !== 'not-visible' || outcome.resolution.retryable !== true) {
          throw new Error('previous public action outcome is unresolved or not retryable');
        }
      }
      const at = new Date().toISOString();
      const record = { intent: structuredClone(intent), jobId: owner, attemptNumber, savedAt: at };
      this._putNotificationState('action_intent', id, record, {
        state: 'saved', createdAt: at, parentId: owner, attemptNumber
      });
      return structuredClone(this._getNotificationState('action_intent', id));
    });
  }

  getPublicActionIntent(actionId) {
    this._assertNotificationStateDay();
    const record = this._getNotificationState('action_intent',
      requiredString(actionId, 'public-action-intent-id', 200));
    return record?.intent ? structuredClone(record.intent) : null;
  }

  _appendPublicOutcomeInTransaction(id, body, recordedAt) {
    if (!this._getNotificationState('action_intent', id)) {
      throw new Error('public action intent not found');
    }
    if ((body.actionId !== undefined && body.actionId !== id) ||
        JSON.stringify(body).length > 32_768 || containsSensitiveField(body)) {
      throw new Error('invalid-public-action-outcome');
    }
    const current = this._getNotificationState('action_outcome', id);
    const history = Array.isArray(current?._history) ? current._history : [];
    const comparable = entry => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
      const { recordedAt: _at, sequence: _seq, ...value } = entry;
      return value;
    };
    const replay = history.find(entry => sameJsonValue(comparable(entry), body));
    if (replay) return structuredClone(replay);
    if (history.length >= 1000) throw new Error('public-action-outcome-history-overflow');
    const at = new Date(isoTime(recordedAt, 'public-action-outcome-recorded-at')).toISOString();
    const entry = { ...structuredClone(body), recordedAt: at, sequence: history.length + 1 };
    const stored = { ...entry, _history: [...history, entry] };
    this._putNotificationState('action_outcome', id, stored, {
      state: typeof entry.resolution?.state === 'string' ? entry.resolution.state : 'recorded',
      createdAt: current?.recordedAt ?? at,
      updatedAt: at
    });
    return structuredClone(entry);
  }

  recordPublicOutcome(actionId, outcome) {
    this._assertNotificationStateDay();
    const id = requiredString(actionId, 'public-action-outcome-action-id', 200);
    if (!outcome || typeof outcome !== 'object' || Array.isArray(outcome)) {
      throw new Error('invalid-public-action-outcome');
    }
    if (outcome.actionId !== undefined && outcome.actionId !== id) {
      throw new Error('public-action-outcome-intent-mismatch');
    }
    if (outcome.communityReservationReleased !== undefined || outcome.reservationId !== undefined) {
      throw new Error('reserved-community-release-marker-cannot-be-submitted-as-an-outcome');
    }
    const {
      recordedAt: _recordedAt, sequence: _sequence, _history: _history, ...body
    } = outcome;
    return this.storage.transactionSync(() => {
      const intent = this.getPublicActionIntent(id);
      if (!intent || typeof intent.kind !== 'string' ||
          typeof intent.idempotencyKey !== 'string' || !intent.idempotencyKey) {
        throw new Error('public-action-outcome-intent-unavailable');
      }
      if ((body.idempotencyKey !== undefined && body.idempotencyKey !== intent.idempotencyKey) ||
          (body.kind !== undefined && body.kind !== intent.kind)) {
        throw new Error('public-action-outcome-intent-mismatch');
      }
      const action = one(this.sql,
        'SELECT slot_released FROM rusty_activity_actions WHERE action_id=?', id);
      if (action?.slot_released === 1) {
        throw new Error('public-action-outcome-terminal-after-community-release');
      }
      return this._appendPublicOutcomeInTransaction(id, {
        ...body,
        actionId: id,
        idempotencyKey: intent.idempotencyKey,
        kind: intent.kind
      }, new Date().toISOString());
    });
  }

  getPublicOutcome(actionId) {
    this._assertNotificationStateDay();
    const value = this._getNotificationState('action_outcome',
      requiredString(actionId, 'public-action-outcome-action-id', 200));
    if (!value) return null;
    const { _history, ...latest } = value;
    return structuredClone(latest);
  }

  getPublicOutcomeHistory(actionId) {
    this._assertNotificationStateDay();
    const value = this._getNotificationState('action_outcome',
      requiredString(actionId, 'public-action-outcome-action-id', 200));
    return structuredClone(Array.isArray(value?._history) ? value._history : []);
  }

  listPublicActionStatesForJobs(jobIds) {
    this._assertNotificationStateDay();
    if (!Array.isArray(jobIds) || jobIds.length > 500) {
      throw new Error('invalid-public-action-state-job-ids');
    }
    const ids = [...new Set(jobIds.map(id => requiredString(id, 'job-id', 200)))];
    const states = [];
    for (const jobId of ids) {
      const intentRow = rows(this.sql,
        "SELECT payload_json,record_id FROM rusty_activity_notification_records WHERE record_type='action_intent' AND parent_id=? ORDER BY attempt_number DESC,created_at DESC,record_id DESC LIMIT 1",
        jobId)[0];
      if (!intentRow) continue;
      let intentRecord;
      try { intentRecord = JSON.parse(intentRow.payload_json); }
      catch { throw new Error('public-action-intent-payload-corrupt'); }
      if (!intentRecord?.intent) throw new Error('public-action-state-intent-missing');
      const outcomeRow = rows(this.sql,
        "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='action_outcome' AND record_id=? LIMIT 1",
        intentRow.record_id)[0];
      let outcome = null;
      if (outcomeRow) {
        try {
          const record = JSON.parse(outcomeRow.payload_json);
          if (record && typeof record === 'object') {
            const { _history, ...latest } = record;
            outcome = latest;
          }
        } catch { throw new Error('public-action-outcome-payload-corrupt'); }
      }
      states.push({
        jobId,
        intent: structuredClone(intentRecord.intent),
        outcome: outcome ? structuredClone(outcome) : null
      });
    }
    return states;
  }

  listJobsByIds(ids) {
    this._assertNotificationStateDay();
    if (!Array.isArray(ids) || ids.length > 100) throw new Error('invalid-job-ids');
    return [...new Set(ids.map(id => requiredString(id, 'job-id', 200)))]
      .flatMap(id => {
        const job = this._getNotificationState('job', id);
        return job ? [job] : [];
      });
  }

  updateJob(job) {
    this._assertNotificationStateDay();
    if (!job || typeof job !== 'object' || Array.isArray(job)) throw new Error('invalid-job');
    const id = requiredString(job.id, 'job-id', 200);
    requiredString(job.idempotencyKey, 'job-idempotency-key', 256);
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('job', id);
      if (!existing) return false;
      if (existing.idempotencyKey !== job.idempotencyKey || existing.kind !== job.kind) {
        throw new Error('job-identity-conflict');
      }
      this._putNotificationState('job', id, structuredClone(job), {
        state: job.state ?? 'queued', createdAt: job.createdAt ?? new Date().toISOString()
      });
      return true;
    });
  }

  listPendingNotificationsWithJobs(limit = 100) {
    return this.listPendingNotifications(limit).map(notification => ({
      ...notification,
      linkedReplyJob: notification.replyJobId ? this.getJob(notification.replyJobId) : null
    }));
  }

  linkNotificationReplyJob(notificationId, replyJobId) {
    this._assertNotificationStateDay();
    const id = requiredString(notificationId, 'notification-id', 256);
    const replyId = requiredString(replyJobId, 'notification-reply-job-id', 200);
    return this.storage.transactionSync(() => {
      const notification = this._getNotificationState('notification', id);
      if (!notification) throw new Error('notification not found');
      if (notification.retiredAt || notification.expiredAt) throw new Error('terminal-notification-cannot-be-linked-to-reply');
      if (notification.replyJobId === replyId) return structuredClone(notification);
      if (notification.replyJobId) throw new Error('notification already linked to a different reply');
      const job = this._getNotificationState('job', replyId);
      if (!job || job.kind !== 'notification-reply') throw new Error('notification reply job must be saved before linking');
      const updated = { ...notification, replyJobId: replyId };
      this._putNotificationState('notification', id, updated, { state: 'pending' });
      return structuredClone(updated);
    });
  }

  acknowledgeNotification(notificationId, replyJobId, at) {
    this._assertNotificationStateDay();
    const id = requiredString(notificationId, 'notification-id', 256);
    const replyId = requiredString(replyJobId, 'notification-reply-job-id', 200);
    isoTime(at, 'notification-acknowledged-at');
    return this.storage.transactionSync(() => {
      const notification = this._getNotificationState('notification', id);
      if (!notification) throw new Error('notification not found');
      if (notification.retiredAt || notification.expiredAt) throw new Error('terminal-notification-cannot-be-acknowledged-by-reply');
      if (notification.acknowledgedAt) {
        if (notification.replyJobId === replyId) return structuredClone(notification);
        throw new Error('notification already acknowledged by a different reply');
      }
      const job = this._getNotificationState('job', replyId);
      if (!job || job.kind !== 'notification-reply') throw new Error('notification reply job must be saved before acknowledgement');
      if (notification.replyJobId && notification.replyJobId !== replyId) throw new Error('notification already linked to a different reply');
      const updated = { ...notification, acknowledgedAt: at, replyJobId: replyId };
      this._putNotificationState('notification', id, updated, { state: 'acknowledged' });
      return structuredClone(updated);
    });
  }

  retireNotification(notificationId, at, reason = 'no-reply-needed', category = null) {
    this._assertNotificationStateDay();
    const id = requiredString(notificationId, 'notification-id', 256);
    isoTime(at, 'notification-retired-at');
    requiredString(reason, 'notification-retirement-reason', 256);
    if (category !== null && (typeof category !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/u.test(category))) {
      throw new Error('invalid-notification-category');
    }
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('notification', id);
      if (!existing) return null;
      if (existing.retiredAt) return structuredClone(existing);
      if (existing.acknowledgedAt || existing.replyJobId || existing.expiredAt) {
        throw new Error('notification-is-already-linked-to-reply-or-terminal-state');
      }
      const updated = {
        ...existing, ...(category ? { category } : {}),
        state: 'retired', retiredAt: at, retirementReason: reason
      };
      this._putNotificationState('notification', id, updated, { state: 'retired' });
      return structuredClone(updated);
    });
  }

  expireNotification(notificationId, at, reason = 'notification-reply-expired') {
    this._assertNotificationStateDay();
    const id = requiredString(notificationId, 'notification-id', 256);
    isoTime(at, 'notification-expired-at');
    requiredString(reason, 'notification-expiry-reason', 256);
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('notification', id);
      if (!existing) return null;
      if (existing.acknowledgedAt || existing.expiredAt || existing.retiredAt) return structuredClone(existing);
      const updated = { ...existing, state: 'expired', expiredAt: at, expiryReason: reason };
      this._putNotificationState('notification', id, updated, { state: 'expired' });
      return structuredClone(updated);
    });
  }


  expireNotifications(entries) {
    this._assertNotificationStateDay();
    if (!Array.isArray(entries) || entries.length > 500) {
      throw new Error('invalid-notification-expiry-entries');
    }
    return this.storage.transactionSync(() => entries.map(entry => {
      const id = requiredString(entry?.notification?.id, 'notification-id', 256);
      const at = entry?.at ?? new Date().toISOString();
      isoTime(at, 'notification-expired-at');
      const reason = requiredString(entry?.reason ?? 'notification-reply-expired',
        'notification-expiry-reason', 256);
      const expectedJob = entry?.expectedReplyJob ?? null;
      const jobUpdate = entry?.replyJobUpdate ?? null;
      if (jobUpdate) {
        if (!expectedJob || expectedJob.id !== jobUpdate.id ||
            expectedJob.kind !== 'notification-reply' || jobUpdate.kind !== 'notification-reply' ||
            !['queued', 'deferred', 'held'].includes(expectedJob.state) ||
            jobUpdate.state !== 'failed' || jobUpdate.reason !== 'notification-reply-expired') {
          throw new Error('invalid-notification-expiry-job-transition');
        }
      }
      const notification = this._getNotificationState('notification', id);
      let notificationExpired = false;
      let replyJobExpired = false;
      if (notification && !notification.acknowledgedAt &&
          !notification.expiredAt && !notification.retiredAt) {
        this._putNotificationState('notification', id, {
          ...notification, state: 'expired', expiredAt: at, expiryReason: reason
        }, { state: 'expired', updatedAt: at });
        notificationExpired = true;
      }
      if (jobUpdate) {
        const currentJob = this._getNotificationState('job', jobUpdate.id);
        if (currentJob && currentJob.kind === 'notification-reply' &&
            currentJob.state === expectedJob.state &&
            (currentJob.reason ?? null) === (expectedJob.reason ?? null)) {
          this._putNotificationState('job', jobUpdate.id, structuredClone(jobUpdate), {
            state: jobUpdate.state, updatedAt: at,
            createdAt: jobUpdate.createdAt ?? at
          });
          replyJobExpired = true;
        }
      }
      return {
        notificationId: id,
        notificationExpired,
        replyJobExpired,
        replyJobId: replyJobExpired ? jobUpdate.id : null
      };
    }));
  }

  saveNotification(notification) {
    this._assertNotificationStateDay();
    const id = requiredString(notification?.id, 'notification-id', 256);
    const receivedAt = notification?.receivedAt;
    isoTime(receivedAt, 'notification-received-at');
    if (!notification || typeof notification !== 'object' || Array.isArray(notification) ||
        JSON.stringify(notification).length > 16_384 || containsSensitiveField(notification)) {
      throw new Error('invalid-notification-record');
    }
    const value = { ...structuredClone(notification), id, receivedAt, acknowledgedAt: null, replyJobId: null };
    return this.storage.transactionSync(() => {
      const existing = this._getNotificationState('notification', id);
      if (existing) {
        const comparable = { ...existing, acknowledgedAt: null, replyJobId: null };
        if (JSON.stringify(comparable) === JSON.stringify(value)) return structuredClone(existing);
        throw new Error('notification-id-conflict');
      }
      this._putNotificationState('notification', id, value, { state: 'pending', createdAt: receivedAt });
      return structuredClone(this._getNotificationState('notification', id));
    });
  }

  getNotification(notificationId) {
    this._assertNotificationStateDay();
    return this._getNotificationState('notification', requiredString(notificationId, 'notification-id', 256));
  }

  getNotificationsByIds(ids) {
    this._assertNotificationStateDay();
    if (!Array.isArray(ids) || ids.length > 1_000) throw new Error('invalid-notification-ids');
    return [...new Set(ids.map(id => requiredString(id, 'notification-id', 256)))]
      .flatMap(id => {
        const value = this._getNotificationState('notification', id);
        return value ? [value] : [];
      });
  }

  listPendingNotifications(limit = 100) {
    this._assertNotificationStateDay();
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 500) {
      throw new Error('invalid-pending-notification-limit');
    }
    return rows(this.sql,
      "SELECT payload_json FROM rusty_activity_notification_records WHERE record_type='notification' AND state='pending' AND json_extract(payload_json,'$.acknowledgedAt') IS NULL AND json_extract(payload_json,'$.expiredAt') IS NULL AND json_extract(payload_json,'$.retiredAt') IS NULL ORDER BY created_at ASC,record_id ASC LIMIT ?",
      limit).map(record => {
        try { return JSON.parse(record.payload_json); }
        catch { throw new Error('notification-state-payload-corrupt'); }
      });
  }

  getSnapshotImportAcknowledgement() {
    const ack = one(this.sql, 'SELECT * FROM rusty_activity_snapshot_import_ack WHERE singleton=1');
    if (!ack) return { status: 'missing' };
    let sectionCounts;
    let publicPostCountReadback;
    let d1SubmittedPostAttempts;
    try {
      sectionCounts = JSON.parse(ack.section_counts_json);
      publicPostCountReadback = JSON.parse(ack.public_post_count_readback_json);
      d1SubmittedPostAttempts = JSON.parse(ack.d1_submitted_post_attempts_json);
    } catch {
      throw new Error('snapshot-import-ack-payload-corrupt');
    }
    return {
      status: 'acknowledged',
      dayUtc: ack.day_utc,
      snapshotAt: ack.snapshot_at,
      fingerprint: ack.fingerprint,
      sectionCounts,
      sourceRowCount: Number(ack.source_row_count),
      publicPostCountReadback,
      d1SubmittedPostAttempts,
      acknowledgedAt: ack.acknowledged_at
    };
  }

  getDayStatus() {
    const day = one(this.sql, 'SELECT * FROM rusty_activity_day WHERE singleton=1');
    if (!day) return { seeded: false };
    const counts = one(this.sql,
      "SELECT SUM(CASE WHEN kind IN ('comment','reply','thread') AND status IN ('started','verified','quarantined') AND slot_released=0 THEN 1 ELSE 0 END) AS comment_reply_reserved, SUM(CASE WHEN kind='post' AND status IN ('started','verified','quarantined') AND slot_released=0 THEN 1 ELSE 0 END) AS posts_reserved, SUM(CASE WHEN status='quarantined' THEN 1 ELSE 0 END) AS quarantined FROM rusty_activity_actions WHERE day_utc=?",
      day.day_utc);
    const pacing = one(this.sql, 'SELECT last_started_at FROM rusty_activity_pacing WHERE singleton=1');
    const actionCommentReplyReserved = Number(counts?.comment_reply_reserved ?? 0);
    const postsReserved = Number(counts?.posts_reserved ?? 0);
    const sharedCommentBudget = this.getSharedCommentReplyBudgetSnapshot(day.day_utc + 'T23:59:59.999Z');
    const commentReplyBudgetAvailable = sharedCommentBudget?.status === 'ok';
    const commentReplyCommitted = commentReplyBudgetAvailable ? sharedCommentBudget.committed : null;
    const commentReplyReserved = commentReplyBudgetAvailable
      ? Math.max(0, commentReplyCommitted - Number(day.comment_reply_seeded))
      : null;
    const postsCommitted = Number(day.posts_seeded) + postsReserved;
    const followReserved = Number(one(this.sql,
      "SELECT COALESCE(SUM(amount),0) AS count FROM rusty_activity_community_reservations WHERE day_utc=? AND bucket='follow' AND status IN ('pending','started','uncertain','settled')",
      day.day_utc)?.count ?? 0);
    const followCommitted = Number(day.follow_seeded ?? 0) + followReserved;
    return {
      seeded: true,
      dayUtc: day.day_utc,
      seedFingerprint: day.fingerprint,
      seededAt: day.seeded_at,
      followSeeded: Number(day.follow_seeded ?? 0),
      followReserved,
      followCommitted,
      commentReplySeeded: Number(day.comment_reply_seeded),
      joinedCommentSeeded: Number(day.joined_comment_seeded ?? 0),
      commentReplyReserved,
      commentReplyCommitted,
      commentReplyBudgetAvailable,
      commentReplyRemaining: commentReplyBudgetAvailable ? Math.max(0, 50 - commentReplyCommitted) : null,
      actionCommentReplyReserved,
      postsSeeded: Number(day.posts_seeded),
      postsReserved,
      postsCommitted,
      postsRemaining: Math.max(0, 5 - postsCommitted),
      quarantined: Number(counts?.quarantined ?? 0),
      lastPublicActionAt: pacing?.last_started_at ?? null,
      lastPostAttemptAt: day.last_post_attempt_at,
      budgetGrantExpiresAt: day.budget_grant_expires_at
    };
  }
}