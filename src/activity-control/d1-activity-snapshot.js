const REQUIRED_SECTIONS = Object.freeze([
  'runtimeRecords',
  'usageReservations',
  'communityActionReservations',
  'researchRecords',
  'researchSchedules',
  'learningRecords',
  'researchScanCursors',
  'researchHistoryGenerations'
]);

const REQUIRED_RUNTIME_RECORD_TYPES = Object.freeze([
  'action_intent',
  'action_outcome',
  'action_submission',
  'ai_quota_lock',
  'heartbeat_event',
  'heartbeat_report',
  'heartbeat_state',
  'job',
  'notification',
  'notification_comment_page_cursor',
  'notification_draft_pacing',
  'notification_page_cursor',
  'notification_scan_cursor',
  'operation_mode',
  'post_draft',
  'post_slot'
]);

export const D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS = Object.freeze({
  runtimeRecords: 20_000,
  usageReservations: 10_000,
  communityActionReservations: 500,
  researchRecords: 20_000,
  researchSchedules: 500,
  learningRecords: 10_000,
  researchScanCursors: 2_000,
  researchHistoryGenerations: 100
});

const IDENTITIES = Object.freeze({
  runtimeRecords: row => JSON.stringify([row.record_type, row.record_id]),
  usageReservations: row => row.id,
  communityActionReservations: row => row.idempotency_key,
  researchRecords: row => row.id,
  researchSchedules: row => row.name,
  learningRecords: row => row.id,
  researchScanCursors: row => row.cursor_id,
  researchHistoryGenerations: row => row.kind
});

function fail(code) {
  throw new Error('d1-activity-snapshot-' + code);
}

function plainObject(value) {
  return Boolean(value) && typeof value === 'object' &&
    !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
}

function nonEmpty(value, max = 256) {
  return typeof value === 'string' && value.length > 0 &&
    value.length <= max && value.trim() === value &&
    !/[\u0000-\u001f]/u.test(value);
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const ms = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

function validIso(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(Date.parse(value)).toISOString() === value;
}

function parseJsonObject(value, code) {
  if (typeof value !== 'string' || value.length > 65_536) fail(code);
  let parsed;
  try { parsed = JSON.parse(value); } catch { fail(code); }
  if (!plainObject(parsed)) fail(code);
  return parsed;
}

function canonical(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) fail('non-finite-number');
    return value;
  }
  if (Array.isArray(value)) return value.map(canonical);
  if (!plainObject(value)) fail('non-json-value');
  const output = Object.create(null);
  for (const key of Object.keys(value).sort()) {
    if (value[key] === undefined) fail('undefined-value');
    output[key] = canonical(value[key]);
  }
  return output;
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');
}

export async function fingerprintD1ActivitySnapshot(snapshot) {
  if (!plainObject(snapshot)) fail('invalid-root');
  const { fingerprint: ignored, ...content } = snapshot;
  const encoded = new TextEncoder().encode(JSON.stringify(canonical(content)));
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return hex(digest);
}

function validateSection(name, section) {
  if (!plainObject(section) || section.complete !== true ||
      !Number.isSafeInteger(section.rowCount) || section.rowCount < 0 ||
      section.sourceCount !== section.rowCount ||
      section.rowCount > D1_ACTIVITY_SNAPSHOT_SECTION_LIMITS[name] ||
      !Array.isArray(section.pages) || section.pages.length < 1 ||
      section.pages.length > 256) fail('section-incomplete:' + name);

  let expectedCursor = null;
  let count = 0;
  const seenCursors = new Set();
  const seenRows = new Set();
  const rows = [];

  for (let index = 0; index < section.pages.length; index += 1) {
    const page = section.pages[index];
    if (!plainObject(page) || !Array.isArray(page.rows) ||
        page.cursor !== expectedCursor ||
        (page.cursor !== null && !nonEmpty(page.cursor, 512)) ||
        (page.nextCursor !== null && !nonEmpty(page.nextCursor, 512)) ||
        !Number.isSafeInteger(page.rowCount) || page.rowCount !== page.rows.length) {
      fail('page-invalid:' + name);
    }
    if (page.cursor !== null) {
      if (seenCursors.has(page.cursor)) fail('page-cursor-cycle:' + name);
      seenCursors.add(page.cursor);
    }
    if (index < section.pages.length - 1 && page.nextCursor === null) {
      fail('page-chain-ended-early:' + name);
    }
    if (index === section.pages.length - 1 && page.nextCursor !== null) {
      fail('page-chain-truncated:' + name);
    }
    for (const row of page.rows) {
      if (!plainObject(row)) fail('row-invalid:' + name);
      let identity;
      if (name === 'runtimeRecords') {
        // The D1 primary key is the pair (record_type, record_id). Validate
        // each component separately; the internal composite separator is not
        // user data and must not be rejected as a control character.
        if (!nonEmpty(row.record_type, 100) || !nonEmpty(row.record_id, 256)) {
          fail('duplicate-or-invalid-row-identity:' + name);
        }
        identity = IDENTITIES[name](row);
      } else {
        identity = IDENTITIES[name](row);
        if (!nonEmpty(identity, 600)) fail('duplicate-or-invalid-row-identity:' + name);
      }
      if (seenRows.has(identity)) fail('duplicate-or-invalid-row-identity:' + name);
      seenRows.add(identity);
      rows.push(row);
    }
    count += page.rows.length;
    expectedCursor = page.nextCursor;
  }

  if (count !== section.rowCount) fail('row-count-mismatch:' + name);
  return rows;
}

function validateRuntimeRows(rows, dayUtc) {
  const byType = new Map();
  const byTypeAndId = new Map();
  for (const row of rows) {
    if (!nonEmpty(row.record_type, 100) || !nonEmpty(row.record_id, 256) ||
        !validIso(row.created_at) || !validIso(row.updated_at) ||
        row.updated_at < row.created_at) fail('runtime-record-invalid');
    const payload = parseJsonObject(row.payload_json, 'runtime-payload-invalid');
    const list = byType.get(row.record_type) ?? [];
    list.push({ row, payload });
    byType.set(row.record_type, list);
    byTypeAndId.set(row.record_type + '\u0000' + row.record_id, { row, payload });
    if (row.day_utc !== null && row.day_utc !== undefined &&
        (!validDay(row.day_utc) || row.day_utc > dayUtc)) fail('runtime-record-day-invalid');
  }
  return { byType, byTypeAndId };
}

function validateUsageReservations(rows, dayUtc, jobs, actionStates) {
  for (const row of rows) {
    if (!nonEmpty(row.id, 256) || !nonEmpty(row.bucket, 100) ||
        !nonEmpty(row.job_id, 256) || !validDay(row.day_utc) || row.day_utc > dayUtc ||
        !['pending', 'unknown', 'settled', 'released'].includes(row.status) ||
        !Number.isFinite(row.estimate) || row.estimate <= 0 ||
        (row.actual !== null && (!Number.isFinite(row.actual) || row.actual < 0)) ||
        !validIso(row.created_at) || !validIso(row.updated_at) ||
        row.updated_at < row.created_at) fail('usage-reservation-invalid');
    let chain;
    try { chain = JSON.parse(row.chain_json); } catch { fail('usage-reservation-chain-invalid'); }
    if (!Array.isArray(chain) || chain.length < 1 || chain.length > 8 ||
        chain.some(item => !nonEmpty(item, 100))) fail('usage-reservation-chain-invalid');
    const owner = jobs.get(row.job_id);
    if (!owner) fail('usage-reservation-owner-orphan');
    if (['ordinaryComments', 'notificationReplies'].includes(row.bucket)) {
      const lifecycle = actionStates.get(row.job_id);
      const expectedKind = row.bucket === 'ordinaryComments'
        ? 'ordinary-comment' : 'notification-reply';
      if (!lifecycle?.intent || !lifecycle?.submission) {
        fail('public-usage-reservation-lifecycle-incomplete');
      }
      if (owner.record.kind !== expectedKind) {
        fail('public-usage-reservation-job-kind-mismatch');
      }
      if (lifecycle.submission.usageReservationId !== row.id) {
        fail('public-usage-reservation-submission-mismatch');
      }
      const expectedChain = [row.bucket, 'commentReplyAttempts'];
      if (JSON.stringify(chain) !== JSON.stringify(expectedChain)) {
        fail('public-usage-reservation-chain-mismatch');
      }
    }
  }
}

function validateCommunityReservations(rows, dayUtc, jobs, actionStates) {
  const ownersByReservationKey = new Map();
  for (const job of jobs.values()) {
    const key = job.payload?.communityReservationKey;
    if (typeof key !== 'string') continue;
    const owners = ownersByReservationKey.get(key) ?? [];
    owners.push(job);
    ownersByReservationKey.set(key, owners);
  }

  for (const row of rows) {
    if (!nonEmpty(row.idempotency_key, 256) || row.day_utc !== dayUtc ||
        !['follow', 'ordinary_comment'].includes(row.bucket) ||
        !['follow-agent', 'thread-participation'].includes(row.action_type) ||
        row.amount !== 1 ||
        !['pending', 'uncertain', 'settled', 'released'].includes(row.status) ||
        !validIso(row.created_at) || !validIso(row.updated_at) ||
        row.updated_at < row.created_at ||
        ((row.status === 'settled') !== validIso(row.settled_at))) {
      fail('community-reservation-invalid');
    }
    if ((row.action_type === 'follow-agent') !== (row.bucket === 'follow')) {
      fail('community-reservation-bucket-mismatch');
    }
    const owners = ownersByReservationKey.get(row.idempotency_key) ?? [];
    if (row.status !== 'released' && owners.length !== 1) {
      fail(owners.length === 0 ? 'community-reservation-owner-orphan' :
        'community-reservation-owner-ambiguous');
    }
    if (owners.length === 1 && owners[0].record?.kind !== row.action_type) {
      fail('community-reservation-owner-kind-mismatch');
    }
    if (row.status !== 'released' && owners.length === 1) {
      const lifecycle = actionStates.get(owners[0].row.record_id);
      if (!lifecycle?.intent || !lifecycle?.submission) {
        fail('community-reservation-owner-lifecycle-incomplete');
      }
    }
  }
}

function validateResearchRows({ researchRecords, researchSchedules, learningRecords,
  researchScanCursors, researchHistoryGenerations }) {
  for (const row of researchRecords) {
    if (!nonEmpty(row.id, 200) || !nonEmpty(row.kind, 100) ||
        !nonEmpty(row.lane, 100) || !validIso(row.created_at) ||
        !validIso(row.updated_at) || row.updated_at < row.created_at) {
      fail('research-record-invalid');
    }
    parseJsonObject(row.payload_json, 'research-record-payload-invalid');
  }
  for (const row of researchSchedules) {
    if (!nonEmpty(row.name, 200) || !validIso(row.next_at)) fail('research-schedule-invalid');
  }
  for (const row of learningRecords) {
    if (!nonEmpty(row.id, 200) || !nonEmpty(row.post_id, 200) ||
        !validIso(row.observed_at) || !Number.isFinite(row.score)) {
      fail('learning-record-invalid');
    }
    parseJsonObject(row.payload_json, 'learning-record-payload-invalid');
  }
  for (const row of researchScanCursors) {
    if (!nonEmpty(row.cursor_id, 256) || !nonEmpty(row.scan_type, 100) ||
        !Number.isSafeInteger(row.version) || row.version < 0 ||
        !['scanning', 'complete', 'deferred'].includes(row.status) ||
        !validIso(row.created_at) || !validIso(row.updated_at) ||
        row.updated_at < row.created_at) fail('research-scan-cursor-invalid');
    parseJsonObject(row.state_json, 'research-scan-cursor-state-invalid');
    if ((row.claim_token === null) !== (row.claim_expires_at === null) ||
        (row.claim_expires_at !== null && !validIso(row.claim_expires_at))) {
      fail('research-scan-cursor-claim-invalid');
    }
  }
  const generations = new Map();
  for (const row of researchHistoryGenerations) {
    if (!nonEmpty(row.kind, 100) || !Number.isSafeInteger(row.generation) ||
        row.generation < 0 || generations.has(row.kind)) fail('research-history-generation-invalid');
    generations.set(row.kind, row.generation);
  }
  for (const kind of ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']) {
    if (!generations.has(kind)) fail('research-history-generation-missing:' + kind);
  }
}

function reconcileRuntimeRecords(rows, dayUtc) {
  const { byType, byTypeAndId } = validateRuntimeRows(rows, dayUtc);
  const jobs = new Map((byType.get('job') ?? []).map(({ row, payload }) => [
    row.record_id, { row, record: payload, payload: payload.payload ?? payload }
  ]));
  const intents = new Map((byType.get('action_intent') ?? []).map(({ row, payload }) => [
    row.record_id, { row, record: payload, intent: payload.intent ?? null }
  ]));
  const submissions = new Map((byType.get('action_submission') ?? []).map(({ row, payload }) => [
    row.record_id, { row, record: payload }
  ]));
  const outcomes = new Map((byType.get('action_outcome') ?? []).map(({ row, payload }) => [
    row.record_id, { row, record: payload }
  ]));

  for (const [id, intentRecord] of intents) {
    const { row, record, intent } = intentRecord;
    const owner = jobs.get(record.jobId);
    if (!owner) fail('action-intent-owner-job-orphan');
    if (!plainObject(intent) || intent.id !== id ||
        record.jobId !== owner.row.record_id ||
        row.parent_id !== owner.row.record_id ||
        row.idempotency_key !== intent.idempotencyKey ||
        owner.record.idempotencyKey !== intent.idempotencyKey ||
        owner.record.kind !== intent.kind ||
        owner.record.sourceId !== intent.sourceId) {
      fail('action-intent-owner-mismatch');
    }
  }
  for (const [id, submissionRecord] of submissions) {
    const intentRecord = intents.get(id);
    if (!intentRecord) fail('action-submission-intent-orphan');
    const { row, record } = submissionRecord;
    const jobId = intentRecord.record.jobId;
    const job = jobs.get(jobId);
    if (!job || record.actionId !== id || record.jobId !== jobId ||
        record.idempotencyKey !== intentRecord.intent.idempotencyKey ||
        row.parent_id !== jobId || row.idempotency_key !== record.idempotencyKey ||
        row.state !== record.state ||
        !['prepared', 'started', 'receipt-saved', 'readback-saved'].includes(record.state)) {
      fail('action-submission-owner-mismatch');
    }
  }
  for (const [id, outcomeRecord] of outcomes) {
    const intentRecord = intents.get(id);
    if (!intentRecord) fail('action-outcome-intent-orphan');
    if (!submissions.has(id)) {
      const owner = jobs.get(intentRecord.record.jobId);
      const outcome = outcomeRecord.record;
      const legacyVisibleThread = owner?.record?.kind === 'thread-participation' &&
        owner.row.state === 'completed' &&
        outcome.resolution?.state === 'visible' &&
        (outcome.publicReadbackEvidence?.visible === true ||
          outcome.publicReadback?.visible === true);
      if (!legacyVisibleThread) fail('action-outcome-submission-orphan');
    }
    if (outcomeRecord.record.actionId !== id ||
        outcomeRecord.record.idempotencyKey !== intentRecord.intent.idempotencyKey) {
      fail('action-outcome-owner-mismatch');
    }
  }
  for (const { payload } of byType.get('notification') ?? []) {
    const replyJobId = payload.replyJobId ?? null;
    if (replyJobId !== null) {
      const owner = jobs.get(replyJobId);
      if (!owner) fail('notification-reply-job-orphan');
      if (owner.record.kind !== 'notification-reply') {
        fail('notification-reply-job-kind-mismatch');
      }
    }
  }
  const actionStates = new Map();
  for (const id of new Set([...intents.keys(), ...submissions.keys(), ...outcomes.keys()])) {
    actionStates.set(id, {
      intent: intents.get(id)?.intent ?? null,
      submission: submissions.get(id)?.record ?? null,
      outcome: outcomes.get(id)?.record ?? null
    });
  }
  return { jobs, actionStates, byType, byTypeAndId };
}

export async function verifyD1ActivitySnapshot(snapshot) {
  if (!plainObject(snapshot) || snapshot.version !== 1 ||
      !validDay(snapshot.dayUtc) || !validIso(snapshot.snapshotAt) ||
      snapshot.snapshotAt.slice(0, 10) !== snapshot.dayUtc ||
      !plainObject(snapshot.recordTypeInventory)) fail('root-invalid');

  const sections = {};
  for (const name of REQUIRED_SECTIONS) {
    if (!Object.hasOwn(snapshot, name)) fail('section-missing:' + name);
    sections[name] = validateSection(name, snapshot[name]);
  }

  const runtime = reconcileRuntimeRecords(sections.runtimeRecords, snapshot.dayUtc);
  const inventory = snapshot.recordTypeInventory;
  for (const type of REQUIRED_RUNTIME_RECORD_TYPES) {
    if (!Number.isSafeInteger(inventory[type]) || inventory[type] < 0) {
      fail('record-type-inventory-incomplete:' + type);
    }
  }
  const actualInventory = {};
  for (const row of sections.runtimeRecords) {
    actualInventory[row.record_type] = (actualInventory[row.record_type] ?? 0) + 1;
  }
  for (const [type, count] of Object.entries(inventory)) {
    if (!Number.isSafeInteger(count) || count < 0 || (actualInventory[type] ?? 0) !== count) {
      fail('record-type-inventory-count-mismatch:' + type);
    }
  }
  for (const [type, count] of Object.entries(actualInventory)) {
    if (inventory[type] !== count) fail('record-type-inventory-count-missing:' + type);
  }

  validateUsageReservations(sections.usageReservations, snapshot.dayUtc,
    runtime.jobs, runtime.actionStates);
  validateCommunityReservations(sections.communityActionReservations, snapshot.dayUtc,
    runtime.jobs, runtime.actionStates);
  validateResearchRows({
    researchRecords: sections.researchRecords,
    researchSchedules: sections.researchSchedules,
    learningRecords: sections.learningRecords,
    researchScanCursors: sections.researchScanCursors,
    researchHistoryGenerations: sections.researchHistoryGenerations
  });

  const expectedFingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  if (!/^[a-f0-9]{64}$/u.test(snapshot.fingerprint ?? '') ||
      snapshot.fingerprint !== expectedFingerprint) fail('fingerprint-mismatch');

  const counts = Object.freeze(Object.fromEntries(REQUIRED_SECTIONS.map(name =>
    [name, sections[name].length])));
  return Object.freeze({
    status: 'verified',
    dayUtc: snapshot.dayUtc,
    snapshotAt: snapshot.snapshotAt,
    fingerprint: expectedFingerprint,
    counts
  });
}

export const D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS = REQUIRED_SECTIONS;
export const D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES = REQUIRED_RUNTIME_RECORD_TYPES;
