import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS,
  verifyD1ActivitySnapshot
} from './d1-activity-snapshot.js';

const RUNTIME_RECORD_TYPES = Object.freeze([
  'action_intent', 'action_outcome', 'action_submission', 'ai_quota_lock',
  'heartbeat_event', 'heartbeat_report', 'heartbeat_state', 'job', 'notification',
  'notification_comment_page_cursor', 'notification_draft_pacing',
  'notification_page_cursor', 'notification_scan_cursor', 'operation_mode',
  'post_draft', 'post_slot'
]);

const RUNTIME_MAPPING_GAPS = Object.freeze({
  action_intent: 'public-action-owner-attempt-and-identity-mapping-not-proven',
  action_outcome: 'outcome-terminal-readback-and-visibility-semantics-not-proven',
  action_submission: 'receipt-readback-state-machine-not-proven',
  ai_quota_lock: 'quota-lock-day-reset-and-idempotent-seed-not-proven',
  heartbeat_event: 'heartbeat-event-slot-profile-identity-and-replay-not-proven',
  heartbeat_report: 'report-persistence-and-completion-parity-not-proven',
  heartbeat_state: 'singleton-lease-recovery-and-holds-parity-not-proven',
  job: 'job-idempotency-and-state-transition-parity-not-proven',
  notification: 'notification-lifecycle-and-linked-reply-job-parity-not-proven',
  notification_comment_page_cursor: 'comment-page-inventory-checkpoint-parity-not-proven',
  notification_draft_pacing: 'pacing-lease-and-timestamp-semantics-not-proven',
  notification_page_cursor: 'page-cursor-cas-and-continuation-parity-not-proven',
  notification_scan_cursor: 'scan-cursor-inventory-and-resume-parity-not-proven',
  operation_mode: 'mode-transition-and-enforcement-parity-not-proven',
  post_draft: 'draft-content-and-publication-linkage-not-proven',
  post_slot: 'scheduled-slot-claim-and-expiry-parity-not-proven'
});

const SECTION_RULES = Object.freeze({
  researchRecords: Object.freeze({
    classification: 'exact-lossless-mapping',
    target: 'rusty_activity_research_records',
    authority: 'non-public-research-state'
  }),
  researchSchedules: Object.freeze({
    classification: 'exact-lossless-mapping',
    target: 'rusty_activity_research_schedules',
    authority: 'non-public-research-state'
  }),
  learningRecords: Object.freeze({
    classification: 'exact-lossless-mapping',
    target: 'rusty_activity_learning_records',
    authority: 'non-public-research-state'
  }),
  researchScanCursors: Object.freeze({
    classification: 'exact-lossless-mapping',
    target: 'rusty_activity_research_scan_cursors',
    authority: 'non-public-research-state'
  }),
  researchHistoryGenerations: Object.freeze({
    classification: 'exact-lossless-mapping',
    target: 'rusty_activity_research_history_generations',
    authority: 'non-public-research-state'
  }),
  usageReservations: Object.freeze({
    classification: 'historical-only',
    target: null,
    reason: 'separate-reservation-ledger-and-reconciliation-not-proven'
  }),
  communityActionReservations: Object.freeze({
    classification: 'historical-only',
    target: null,
    reason: 'target-lifecycle-parity-and-claim-fence-not-proven'
  })
});

function fail(code) {
  throw new Error('d1-activity-projection-plan-' + code);
}

function identityFor(section, row) {
  switch (section) {
    case 'runtimeRecords': return section + ':' + row.record_type + ':' + row.record_id;
    case 'usageReservations': return section + ':' + row.id;
    case 'communityActionReservations': return section + ':' + row.idempotency_key;
    case 'researchRecords': return section + ':' + row.id;
    case 'researchSchedules': return section + ':' + row.name;
    case 'learningRecords': return section + ':' + row.id;
    case 'researchScanCursors': return section + ':' + row.cursor_id;
    case 'researchHistoryGenerations': return section + ':' + row.kind;
    default: fail('unknown-section:' + section);
  }
}

function classify(section, row) {
  if (section === 'runtimeRecords') {
    return {
      sourceSection: section,
      sourceIdentity: identityFor(section, row),
      classification: 'unsupported-conflicting',
      target: null,
      reason: getD1RuntimeProjectionGap(row.record_type),
      createsAuthority: false
    };
  }
  const rule = SECTION_RULES[section];
  if (!rule) fail('section-rule-missing:' + section);
  return {
    sourceSection: section,
    sourceIdentity: identityFor(section, row),
    classification: rule.classification,
    target: rule.target,
    reason: rule.reason ?? null,
    authority: rule.authority ?? 'none',
    createsAuthority: false
  };
}

/**
 * Build a deterministic, read-only projection plan from a fully verified
 * snapshot. This function performs no storage access and never creates
 * operational claims, send permits, AI allowance or budget authority.
 */
export async function createD1ActivityProjectionPlan(snapshot) {
  const verification = await verifyD1ActivitySnapshot(snapshot);
  const classifications = [];
  const sectionCounts = {};

  for (const section of D1_ACTIVITY_SNAPSHOT_REQUIRED_SECTIONS) {
    const sourceRows = snapshot[section].pages.flatMap(page => page.rows);
    const entries = sourceRows.map(row => classify(section, row));
    entries.sort((a, b) => a.sourceIdentity.localeCompare(b.sourceIdentity));
    sectionCounts[section] = entries.length;
    classifications.push(...entries);
  }

  const expectedCount = Object.values(sectionCounts).reduce((sum, count) => sum + count, 0);
  if (classifications.length !== expectedCount ||
      new Set(classifications.map(item => item.sourceIdentity)).size !== expectedCount) {
    fail('source-classification-incomplete-or-duplicate');
  }

  const unsupportedCount = classifications.filter(item =>
    item.classification === 'unsupported-conflicting').length;
  const historicalOnlyCount = classifications.filter(item =>
    item.classification === 'historical-only').length;
  const exactMappingCount = classifications.filter(item =>
    item.classification === 'exact-lossless-mapping').length;

  return Object.freeze({
    status: unsupportedCount > 0 ? 'blocked-unsupported-mapping' :
      historicalOnlyCount > 0 ? 'blocked-unpreserved-historical-records' :
        'classified-awaiting-transaction-proof',
    dayUtc: verification.dayUtc,
    sourceFingerprint: verification.fingerprint,
    sourceRecordCount: expectedCount,
    sectionCounts: Object.freeze({ ...sectionCounts }),
    classificationCounts: Object.freeze({
      exactLosslessMapping: exactMappingCount,
      historicalOnly: historicalOnlyCount,
      unsupportedConflicting: unsupportedCount
    }),
    createsAuthority: false,
    grantsAiAllowance: false,
    createsClaimableActions: false,
    classifications: Object.freeze(classifications.map(item => Object.freeze(item)))
  });
}

export function assertD1ActivityProjectionPlanReady(plan) {
  if (!plan || plan.createsAuthority !== false ||
      plan.grantsAiAllowance !== false || plan.createsClaimableActions !== false) {
    fail('plan-authority-invariant-invalid');
  }
  if (plan.status !== 'classified-awaiting-transaction-proof' ||
      plan.classificationCounts?.unsupportedConflicting !== 0 ||
      plan.classificationCounts?.historicalOnly !== 0) {
    fail('unsupported-source-mapping');
  }
  return true;
}

/** Return the fail-closed reason for a D1 runtime type without reading storage. */
export function getD1RuntimeProjectionGap(recordType) {
  return RUNTIME_MAPPING_GAPS[recordType] ?? 'unknown-runtime-record-type';
}
