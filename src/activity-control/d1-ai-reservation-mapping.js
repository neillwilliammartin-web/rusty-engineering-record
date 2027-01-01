import { verifyD1ActivitySnapshot } from './d1-activity-snapshot.js';

const AI_PURPOSE_BUCKETS = Object.freeze({
  'scheduled-post': Object.freeze(['aiScheduledPosts']),
  'community-comment': Object.freeze(['aiCommunityComments']),
  'community-comment-repair': Object.freeze(['aiCommunityCommentRepairs']),
  'conversation-follow-up': Object.freeze(['aiConversationReturns']),
  'initial-discussion-comment': Object.freeze(['aiInitialDiscussionComments']),
  // Notification repair retains the notification-reply reservation purpose
  // while using its separate bucket override.
  'notification-reply': Object.freeze(['aiNotificationReplies', 'aiNotificationReplyRepairs']),
  'research-recommendation': Object.freeze(['aiResearchRecommendations']),
  'research-scout': Object.freeze(['aiResearchRecommendations']),
  'research-skeptic': Object.freeze(['aiResearchRecommendations']),
  'research-synthesizer': Object.freeze(['aiResearchRecommendations']),
  'writing-critic': Object.freeze(['aiWritingCritiques']),
  verification: Object.freeze(['aiVerificationChecks'])
});

const AI_BUCKET_CHAINS = Object.freeze({
  aiScheduledPosts: Object.freeze(['aiScheduledPosts', 'aiNeurons']),
  aiWritingCritiques: Object.freeze(['aiWritingCritiques', 'aiNeurons']),
  aiCommunityComments: Object.freeze(['aiCommunityComments', 'aiCommunityWriting', 'aiNeurons']),
  aiCommunityCommentRepairs: Object.freeze(['aiCommunityCommentRepairs', 'aiCommunityWriting', 'aiNeurons']),
  aiConversationReturns: Object.freeze(['aiConversationReturns', 'aiCommunityWriting', 'aiNeurons']),
  aiInitialDiscussionComments: Object.freeze(['aiInitialDiscussionComments', 'aiCommunityWriting', 'aiNeurons']),
  aiNotificationReplies: Object.freeze(['aiNotificationReplies', 'aiNeurons']),
  aiNotificationReplyRepairs: Object.freeze(['aiNotificationReplyRepairs', 'aiNeurons']),
  aiVerificationChecks: Object.freeze(['aiVerificationChecks', 'aiNeurons']),
  aiResearchRecommendations: Object.freeze(['aiResearchRecommendations', 'aiNeurons'])
});

const PUBLIC_ACTION_BUCKETS = new Set(['ordinaryComments', 'notificationReplies']);
const PROVIDER_MODEL_PATTERN = /^@[a-z0-9][a-z0-9/_-]{2,119}$/iu;
const POLICY_VERSION = 'rusty-ai-reservation-reconciliation-v1';

function sectionRows(snapshot, section) {
  return snapshot[section].pages.flatMap(page => page.rows);
}

function blocker(sourceId, code) {
  return Object.freeze({ sourceId, code });
}

function validIso(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(Date.parse(value)).toISOString() === value;
}

function validDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    Number.isFinite(Date.parse(value + 'T00:00:00.000Z')) &&
    new Date(Date.parse(value + 'T00:00:00.000Z')).toISOString().slice(0, 10) === value;
}

function purposeFromReservationId(reservationId) {
  if (reservationId.startsWith('ai-writing:')) {
    return reservationId.slice('ai-writing:'.length).split(':', 1)[0] || null;
  }
  if (reservationId.startsWith('ai-') && reservationId.includes(':')) {
    return reservationId.slice(3, reservationId.indexOf(':')) || null;
  }
  return null;
}

async function sourceReservationId(jobId) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jobId));
  const hash = Array.from(new Uint8Array(digest),
    byte => byte.toString(16).padStart(2, '0')).join('');
  return 'usage-ai-' + hash;
}

function targetRecordIsValid(record) {
  return record && typeof record === 'object' && !Array.isArray(record) &&
    typeof record.reservationId === 'string' && record.reservationId.length > 0 &&
    validDay(record.dayUtc) &&
    typeof record.bucket === 'string' && record.bucket.length > 0 &&
    Number.isSafeInteger(record.reservedNeurons) && record.reservedNeurons > 0 &&
    Number.isSafeInteger(record.actualNeurons) && record.actualNeurons >= 0 &&
    typeof record.purpose === 'string' && record.purpose.length > 0 &&
    validIso(record.reservedAt) && validIso(record.settledAt) &&
    ['measured', 'estimated'].includes(record.usageSource) &&
    record.status === 'settled' &&
    record.provider === 'cloudflare-workers-ai' &&
    typeof record.providerModel === 'string' &&
    PROVIDER_MODEL_PATTERN.test(record.providerModel);
}

/**
 * Read-only D1-to-Activity-Control AI ledger reconciliation.
 * This never imports records or grants allowance; it only reports exact
 * historical parity when source and target records match every mapped field.
 */
export async function reconcileD1AiReservationLedger(snapshot, targetReservations = []) {
  const verified = await verifyD1ActivitySnapshot(snapshot);
  if (!Array.isArray(targetReservations) || targetReservations.length > 10_000) {
    throw new TypeError('target AI reservation list is invalid');
  }

  const sourceRows = sectionRows(snapshot, 'usageReservations');
  const aiRows = sourceRows.filter(row => Object.hasOwn(AI_BUCKET_CHAINS, row.bucket));
  const publicActionRows = sourceRows.filter(row => PUBLIC_ACTION_BUCKETS.has(row.bucket));
  const unsupportedRows = sourceRows.filter(row =>
    !Object.hasOwn(AI_BUCKET_CHAINS, row.bucket) && !PUBLIC_ACTION_BUCKETS.has(row.bucket));

  const blockers = [];
  const targetById = new Map();
  for (const record of targetReservations) {
    if (!record || typeof record.reservationId !== 'string' || !record.reservationId) {
      blockers.push(blocker(null, 'target-reservation-identity-invalid'));
      continue;
    }
    if (targetById.has(record.reservationId)) {
      blockers.push(blocker(record.reservationId, 'target-reservation-identity-ambiguous'));
      continue;
    }
    targetById.set(record.reservationId, record);
  }

  for (const row of unsupportedRows) {
    blockers.push(blocker(row.id, row.bucket === 'aiCalls'
      ? 'ai-calls-purpose-unmapped' : 'source-usage-bucket-unsupported'));
  }

  const sourceJobIds = new Set();
  const matchedTargetIds = new Set();
  const records = [];

  for (const row of aiRows) {
    const rowBlockers = [];
    const add = code => rowBlockers.push(blocker(row.id, code));
    const jobId = row.job_id;

    if (sourceJobIds.has(jobId)) add('source-ai-job-id-duplicate');
    sourceJobIds.add(jobId);

    const purpose = purposeFromReservationId(jobId);
    if (!purpose || !Object.hasOwn(AI_PURPOSE_BUCKETS, purpose)) {
      add('source-ai-purpose-unmapped');
    } else if (!AI_PURPOSE_BUCKETS[purpose].includes(row.bucket)) {
      add('source-ai-purpose-bucket-mismatch');
    }

    let chain;
    try { chain = JSON.parse(row.chain_json); } catch { chain = null; }
    const expectedChain = AI_BUCKET_CHAINS[row.bucket];
    if (!Array.isArray(chain) || JSON.stringify(chain) !== JSON.stringify(expectedChain)) {
      add('source-ai-chain-mismatch');
    }

    if (await sourceReservationId(jobId) !== row.id) {
      add('source-ai-reservation-id-mismatch');
    }
    if (row.status !== 'settled') add('source-ai-lifecycle-unsupported:' + row.status);
    if (!Number.isSafeInteger(row.estimate) || row.estimate < 1) {
      add('source-ai-estimate-not-integer-neurons');
    }
    if (!Number.isSafeInteger(row.actual) || row.actual < 0) {
      add('source-ai-actual-not-integer-neurons');
    }
    if (!['measured', 'estimated'].includes(row.usage_source)) {
      add('source-ai-usage-source-missing');
    }

    const target = targetById.get(jobId);
    if (!target) {
      add('target-ai-reservation-missing');
    } else {
      matchedTargetIds.add(jobId);
      if (!targetRecordIsValid(target)) {
        add('target-ai-reservation-invalid');
      } else {
        if (target.dayUtc !== row.day_utc) add('target-ai-day-mismatch');
        if (target.bucket !== row.bucket) add('target-ai-bucket-mismatch');
        if (target.reservedNeurons !== row.estimate) add('target-ai-estimate-mismatch');
        if (target.actualNeurons !== row.actual) add('target-ai-actual-mismatch');
        if (target.purpose !== purpose) add('target-ai-purpose-mismatch');
        if (target.reservedAt !== row.created_at) add('target-ai-reserved-at-mismatch');
        // These are independently committed stores: each settlement method
        // stamps its own wall-clock time. Compare ordering, not byte equality.
        if (Date.parse(target.settledAt) < Date.parse(target.reservedAt)) {
          add('target-ai-settled-before-reserved');
        }
        if (Date.parse(row.updated_at) < Date.parse(row.created_at)) {
          add('source-ai-settled-before-reserved');
        }
        if (target.usageSource !== row.usage_source) add('target-ai-usage-source-mismatch');
      }
    }

    if (rowBlockers.length) blockers.push(...rowBlockers);
    else records.push(Object.freeze({
      sourceReservationId: row.id,
      sourceJobId: jobId,
      targetReservationId: target.reservationId,
      dayUtc: row.day_utc,
      bucket: row.bucket,
      purpose,
      reservedNeurons: row.estimate,
      actualNeurons: row.actual,
      reservedAt: row.created_at,
      settledAt: row.updated_at,
      usageSource: row.usage_source,
      provider: target.provider,
      providerModel: target.providerModel,
      sourceChainJson: row.chain_json,
      sourceRowJson: JSON.stringify(row)
    }));
  }

  for (const record of targetReservations) {
    if (typeof record?.reservationId === 'string' && !matchedTargetIds.has(record.reservationId)) {
      blockers.push(blocker(record.reservationId, 'target-ai-reservation-unmatched'));
    }
  }

  return Object.freeze({
    status: blockers.length ? 'blocked'
      : aiRows.length ? 'reconciled-historical-only' : 'no-ai-reservations',
    policyVersion: POLICY_VERSION,
    dayUtc: verified.dayUtc,
    sourceFingerprint: verified.fingerprint,
    sourceAiReservationCount: aiRows.length,
    sourcePublicActionUsageCount: publicActionRows.length,
    targetReservationCount: targetReservations.length,
    matchedCount: records.length,
    blockers: Object.freeze(blockers),
    records: Object.freeze(records),
    createsAuthority: false,
    grantsAiAllowance: false,
    createsClaimableActions: false
  });
}

export const D1_AI_RESERVATION_PURPOSE_BUCKETS = AI_PURPOSE_BUCKETS;
export const D1_AI_RESERVATION_BUCKET_CHAINS = AI_BUCKET_CHAINS;
