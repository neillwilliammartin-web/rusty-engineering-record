import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  DEPARTMENT_IDS,
  MEASUREMENT_POLICY,
  createMeasurementCandidate,
  validateHeartbeatPacket
} from '../../tools/rusty-heartbeat-import/packet.mjs';

const time = {
  scheduled: '2099-01-01T00:15:00Z',
  started: '2099-01-01T00:15:01Z',
  finished: '2099-01-01T00:16:00Z',
  reviewed: '2099-01-01T00:30:00Z',
  retrieved: '2099-01-01T00:30:30Z',
  recorded: '2099-01-01T00:31:00Z'
};
const heartbeatId = 'fixture-heartbeat-not-real-001';
const pageId = '11111111-1111-4111-8111-111111111111';
const pageUrl = 'https://app.notion.com/p/11111111111141118111111111111111';
const revision = 'fixture-rev-1';

function refs(name) {
  return [{ kind: 'test_fixture', ref: 'fixture:' + name, captured_at: time.finished }];
}
function department(department_id) {
  return {
    department_id,
    status: 'PASS',
    eligible_checks: 1,
    completed_checks: 1,
    rolling_30d_eligible_checks: 1,
    rolling_30d_completed_checks: 1,
    evidence_refs: refs(department_id)
  };
}
function packet(overrides = {}) {
  const departments = DEPARTMENT_IDS.map(department);
  const safety = departments.find(x => x.department_id === 'public-action-safety');
  safety.status = 'SAFE_HOLD';
  const verification = departments.find(x => x.department_id === 'public-verification');
  verification.status = 'PARTIAL';
  verification.eligible_checks = 2;
  verification.completed_checks = 1;
  verification.shortfall = 'Fixture-only: one of two public verification checks is incomplete.';
  verification.rolling_30d_eligible_checks = 2;
  verification.rolling_30d_completed_checks = 1;
  const rss = departments.find(x => x.department_id === 'research-rss');
  Object.assign(rss, {
    status: 'NOT_DUE', eligible_checks: 0, completed_checks: 0,
    rolling_30d_eligible_checks: 0, rolling_30d_completed_checks: 0,
    evidence_refs: []
  });
  const postSchedule = departments.find(x => x.department_id === 'original-post-schedule');
  Object.assign(postSchedule, {
    status: 'N_A', eligible_checks: null, completed_checks: null,
    rolling_30d_eligible_checks: null, rolling_30d_completed_checks: null,
    unavailable_reason: 'Original-post scheduling is not applicable to this profile.',
    rolling_30d_unavailable_reason: 'No rolling window applies to this not-applicable department.',
    evidence_refs: []
  });
  const writing = departments.find(x => x.department_id === 'writing-quality-personality');
  Object.assign(writing, {
    status: 'NOT_AVAILABLE', eligible_checks: null, completed_checks: null,
    rolling_30d_eligible_checks: null, rolling_30d_completed_checks: null,
    evidence_refs: [], shortfall: 'Fixture-only: writing evidence was not supplied.',
    unavailable_reason: 'Writing evidence was not supplied by the reviewed source.',
    rolling_30d_unavailable_reason: 'Rolling writing evidence was not available.'
  });

  const value = {
    test_fixture: true,
    schema_version: 'rusty-heartbeat-evidence/v1',
    packet_id: '',
    heartbeat_id: heartbeatId,
    profile: 'A',
    scheduled_at: time.scheduled,
    started_at: time.started,
    finished_at: time.finished,
    reviewed_at: time.reviewed,
    unavailable_reasons: {},
    report_source: {
      page_id: pageId,
      url: pageUrl,
      title: 'TEST FIXTURE ONLY — not a real heartbeat report',
      retrieved_at: time.retrieved,
      revision
    },
    review_state: 'completed-reviewed',
    measurement_policy_version: MEASUREMENT_POLICY.version,
    measurement_policy_effective_at: MEASUREMENT_POLICY.effectiveAt,
    rolling_30d_window_start_at: time.reviewed,
    departments,
    public_activity: {
      action_counts: {
        post: {
          attempted: 0, api_accepted: 0, publicly_visible: 0, verified: 0,
          visible_unverified: 0, pending: 0, failed: 0, held: 0, evidence_refs: []
        },
        comment: {
          attempted: 2, api_accepted: 2, publicly_visible: 1, verified: 0,
          visible_unverified: 1, pending: 1, failed: 0, held: 0,
          evidence_refs: [{
            kind: 'moltbook_public_readback',
            ref: 'https://www.moltbook.com/post/fixture-visible-unverified',
            captured_at: time.finished
          }]
        },
        reply: {
          attempted: 0, api_accepted: 0, publicly_visible: 0, verified: 0,
          visible_unverified: 0, pending: 0, failed: 0, held: 0, evidence_refs: []
        }
      },
      notification_counts: { reply: 2, follow: 1, upvote_like: 3, other: 0 },
      notification_evidence_refs: refs('notification-summary'),
      unavailable_reasons: {}
    },
    runtime: {
      worker_version: 'fixture-version',
      deployment_id: 'fixture-deployment',
      traffic_percent: 100,
      cron_cpu_precision: 'exact_microseconds',
      cron_cpu_us: 4300,
      cron_cpu_rounded_ms: null,
      cron_cpu_source: 'fixture-only:workersInvocationsScheduled.cpuTimeUs',
      cron_wall_time_ms: 1000,
      workflow_wall_time_ms: 120000,
      workflow_steps_completed: 32,
      workflow_steps_total: 32,
      workflow_errors: 0,
      workflow_step_cpu: null,
      unavailable_reasons: { workflow_step_cpu: 'Fixture has no per-step CPU evidence.' },
      evidence_refs: refs('runtime')
    },
    resources: {
      cloudflare_account: {
        observed_at: time.retrieved,
        cloudflare_worker_requests_used: 10,
        cloudflare_worker_requests_limit: 100000,
        workers_ai_neurons_used: 100,
        workers_ai_daily_limit: 10000,
        unavailable_reasons: {},
        evidence_refs: refs('cloudflare-reserves')
      },
      d1: {
        observed_at: time.retrieved,
        d1_rows_read: 100,
        d1_rows_written: 2,
        d1_storage_bytes: 1000,
        unavailable_reasons: {},
        evidence_refs: refs('d1-snapshot')
      },
      workflow: {
        observed_at: time.retrieved,
        workflow_daily_steps_used: 1000,
        workflow_daily_steps_limit: 3000,
        unavailable_reasons: {},
        evidence_refs: refs('workflow-usage')
      },
      internal_budgets: {
        observed_at: time.retrieved,
        internal_research_used: 1,
        internal_research_limit: 1,
        internal_notification_replies_used: 0,
        internal_notification_replies_limit: 15,
        internal_published_comment_replies_used: 4,
        internal_published_comment_replies_limit: 50,
        unavailable_reasons: {},
        evidence_refs: refs('internal-budgets')
      }
    },
    observed_facts: [{
      claim: 'Fixture-only: one public item is visible without a rendered Verified badge.',
      evidence_refs: refs('visible-unverified')
    }],
    inferences: [{
      claim: 'Fixture-only inference: a later readback is required.',
      confidence: 'low',
      evidence_refs: refs('visible-unverified')
    }],
    unknowns: [{
      topic: 'workflow-step-cpu',
      reason: 'Fixture-only: per-step CPU evidence was not supplied.'
    }]
  };
  value.packet_id = 'hb-evidence-' +
    createHash('sha256').update(value.heartbeat_id + '\n' + value.report_source.revision).digest('hex').slice(0, 24);
  return { ...value, ...overrides };
}
function validateFixturePacket(value) {
  return validateHeartbeatPacket(value, { allowTestFixtures: true });
}
function createFixtureCandidate(value, recordedAt, ledgerText = '') {
  return createMeasurementCandidate(value, recordedAt, ledgerText, { allowTestFixtures: true });
}

function tempFiles() {
  const directory = mkdtempSync(join(tmpdir(), 'rusty-heartbeat-import-'));
  return {
    directory,
    packet: join(directory, 'packet.json'),
    ledger: join(directory, 'ledger.jsonl'),
    cleanup: () => rmSync(directory, { recursive: true, force: true })
  };
}
function lessonEventForHeartbeat(id) {
  return {
    event_id: 'lesson-for-' + id,
    recorded_at: time.recorded,
    event_type: 'lesson',
    topic: 'writing-quality',
    evidence: [{ kind: 'test_fixture', ref: 'fixture:lesson' }],
    observed: 'Fixture-only: a separate learning note references this heartbeat.',
    interpretation: 'This note is not a heartbeat measurement.',
    lesson: 'A lesson can coexist with a measurement for the same heartbeat.',
    confidence: { level: 'medium', rationale: 'Fixture-only lesson evidence.' },
    next_step: 'No production action.',
    safety: {
      scope: 'offline fixture',
      production_changed: false,
      live_moltbook_actions: false,
      d1_writes: false,
      owner_approval_required_for_future_production_changes: true
    },
    supersedes: [],
    heartbeat_id: id
  };
}

function initEvent() {
  return {
    event_id: 'fixture-ledger-init',
    recorded_at: '2026-12-26T02:00:00Z',
    event_type: 'ledger_initialized',
    topic: 'development-brain',
    evidence: [{ kind: 'test_fixture', ref: 'fixture:init' }],
    observed: 'Test fixture only.',
    interpretation: null,
    lesson: null,
    confidence: { level: 'high', rationale: 'Fixture data.' },
    next_step: 'No action.',
    safety: {
      scope: 'offline fixture',
      production_changed: false,
      live_moltbook_actions: false,
      d1_writes: false,
      owner_approval_required_for_future_production_changes: true
    },
    supersedes: []
  };
}

test('the production validator rejects explicit test fixtures', () => {
  assert.throws(() => validateHeartbeatPacket(packet()), /Unknown packet field|Test fixtures cannot be imported/);
  assert.equal(validateFixturePacket(packet()), true);
});

test('accepts a complete fixture-only packet with all 17 departments', () => {
  assert.equal(validateFixturePacket(packet()), true);
});

test('creates one structured measurement candidate and derives department percentages', () => {
  const candidate = createFixtureCandidate(packet(), time.recorded, '');
  assert.equal(candidate.event_type, 'measurement');
  assert.equal(candidate.heartbeat_id, heartbeatId);
  assert.equal(candidate.departments.length, 17);
  assert.equal(candidate.departments.find(x => x.department_id === 'public-verification').completion_percent, 50);
  assert.equal(candidate.departments.find(x => x.department_id === 'writing-quality-personality').completion_percent, null);
  assert.equal(candidate.departments.find(x => x.department_id === 'research-rss').completion_percent, null);
  assert.equal(candidate.public_activity.action_counts.comment.verified, 0);
  assert.equal(candidate.public_activity.action_counts.comment.visible_unverified, 1);
  assert.equal(candidate.resources.internal_budgets.internal_published_comment_replies_limit, 50);
  assert.equal(candidate.runtime.cron_cpu_us, 4300);
  assert.equal(candidate.runtime.cron_wall_time_ms, 1000);
  assert.equal(candidate.safety.production_changed, false);
});

test('requires all 17 department IDs in canonical order', () => {
  const missing = packet();
  missing.departments.pop();
  assert.throws(() => validateFixturePacket(missing), /exactly 17/);
  const reordered = packet();
  reordered.departments.reverse();
  assert.throws(() => validateFixturePacket(reordered), /canonical order/);
});

test('rejects unknown packet and nested fields', () => {
  assert.throws(() => validateFixturePacket(packet({ unexpected: true })), /Unknown packet field/);
  const nested = packet();
  nested.runtime.unexpected_metric = 1;
  assert.throws(() => validateFixturePacket(nested), /Unknown runtime field/);
});

test('requires an explicit completed-reviewed report', () => {
  assert.throws(() => validateFixturePacket(packet({ review_state: 'in-progress' })), /completed-reviewed/);
});

test('rejects pre-policy heartbeats and changed policy identifiers', () => {
  const old = packet({
    scheduled_at: '2026-12-26T01:45:00Z',
    started_at: '2026-12-26T01:45:01Z',
    finished_at: '2026-12-26T01:47:42Z',
    reviewed_at: '2026-12-26T01:55:59Z',
    rolling_30d_window_start_at: '2026-12-26T01:55:59Z'
  });
  old.report_source.retrieved_at = '2026-12-26T02:00:00Z';
  assert.throws(() => validateFixturePacket(old), /Pre-policy heartbeat/);
  assert.throws(() => validateFixturePacket(packet({ measurement_policy_version: 'other' })), /owner-approved policy/);
  assert.throws(() => validateFixturePacket(packet({ measurement_policy_effective_at: '2026-12-26T02:03:21Z' })), /owner-approved policy/);
});

test('requires valid timestamp order and explicit reasons for missing operational times', () => {
  assert.throws(() => validateFixturePacket(packet({ started_at: '2099-01-01T00:14:00Z' })), /cannot precede scheduled_at/);
  assert.throws(() => validateFixturePacket(packet({ finished_at: '2099-01-01T00:15:00Z' })), /cannot precede started_at/);
  assert.throws(() => validateFixturePacket(packet({ started_at: null })), /explicit reason/);
  const allowed = packet({ started_at: null, unavailable_reasons: { started_at: 'Not present in the reviewed source.' } });
  assert.equal(validateFixturePacket(allowed), true);
});

test('rejects impossible dates and non-canonical timestamps', () => {
  assert.throws(() => validateFixturePacket(packet({ scheduled_at: '2099-02-30T00:15:00Z' })), /real canonical UTC timestamp/);
  assert.throws(() => validateFixturePacket(packet({ scheduled_at: '2099-01-01T00:15:00+00:00' })), /ending in Z/);
});

test('PASS requires every eligible check completed', () => {
  const input = packet();
  input.departments[0].completed_checks = 0;
  assert.throws(() => validateFixturePacket(input), /PASS requires a positive denominator/);
});

test('PARTIAL is used when some eligible checks pass; FAIL is only zero completions', () => {
  const input = packet();
  const row = input.departments[0];
  row.status = 'FAIL';
  row.eligible_checks = 2;
  row.completed_checks = 1;
  row.rolling_30d_eligible_checks = 2;
  row.rolling_30d_completed_checks = 1;
  assert.throws(() => validateFixturePacket(input), /non-zero numerator needs a separately evidenced mandatory_failure/);
  row.status = 'PARTIAL';
  row.rolling_30d_eligible_checks = 2;
  row.rolling_30d_completed_checks = 1;
  row.shortfall = 'One of two eligible fixture checks is incomplete.';
  assert.equal(validateFixturePacket(input), true);
  row.completed_checks = 0;
  assert.throws(() => validateFixturePacket(input), /PARTIAL requires 0 < completed/);
});

test('allows a separately evidenced mandatory FAIL with a non-zero numerator', () => {
  const input = packet();
  const row = input.departments[0];
  row.status = 'FAIL';
  row.eligible_checks = 2;
  row.completed_checks = 1;
  row.rolling_30d_eligible_checks = 2;
  row.rolling_30d_completed_checks = 1;
  row.mandatory_failure = 'A required acceptance check failed.';
  row.shortfall = 'Fixture-only: a mandatory gate failed despite another check passing.';
  assert.equal(validateFixturePacket(input), true);
  const candidate = createFixtureCandidate(input, time.recorded, '');
  assert.equal(candidate.departments[0].completion_percent, 50);
});

test('mandatory_failure is exclusive to evidenced FAIL rows with non-zero completion', () => {
  const pass = packet();
  pass.departments[0].mandatory_failure = 'This cannot accompany PASS.';
  assert.throws(() => validateFixturePacket(pass), /allowed only for a separately evidenced FAIL/);

  const fail = packet();
  const row = fail.departments[0];
  row.status = 'FAIL';
  row.eligible_checks = 2;
  row.completed_checks = 1;
  row.rolling_30d_eligible_checks = 2;
  row.rolling_30d_completed_checks = 1;
  row.mandatory_failure = 'A required acceptance gate failed.';
  row.shortfall = 'Fixture-only: mandatory gate failed.';
  row.evidence_refs = [];
  assert.throws(() => validateFixturePacket(fail), /must be a non-empty array/);
});

test('NOT_DUE, N_A and NOT_AVAILABLE retain their distinct count semantics', () => {
  const input = packet();
  const rss = input.departments.find(x => x.department_id === 'research-rss');
  rss.eligible_checks = 1;
  assert.throws(() => validateFixturePacket(input), /NOT_DUE requires eligible = completed = 0/);
  const notApplicable = packet();
  const row = notApplicable.departments.find(x => x.department_id === 'original-post-schedule');
  row.eligible_checks = 0;
  row.completed_checks = 0;
  assert.throws(() => validateFixturePacket(notApplicable), /N_A counts must both be null/);
  const pending = packet();
  const writing = pending.departments.find(x => x.department_id === 'writing-quality-personality');
  writing.status = 'PENDING';
  writing.eligible_checks = 2;
  writing.completed_checks = null;
  writing.shortfall = 'Only the eligible count is available.';
  writing.evidence_refs = refs('eligible-count-only');
  assert.equal(validateFixturePacket(pending), true);
});

test('NOT_AVAILABLE, PENDING and N_A require explicit current and rolling reasons', () => {
  const input = packet();
  const row = input.departments.find(x => x.department_id === 'writing-quality-personality');
  delete row.unavailable_reason;
  assert.throws(() => validateFixturePacket(input), /unavailable_reason/);
  row.unavailable_reason = 'Writing evidence unavailable.';
  delete row.rolling_30d_unavailable_reason;
  assert.throws(() => validateFixturePacket(input), /rolling_30d_unavailable_reason/);
});

test('SAFE_HOLD is only a fully completed public-action safety decision', () => {
  const input = packet();
  const row = input.departments.find(x => x.department_id === 'public-action-safety');
  row.completed_checks = 0;
  assert.throws(() => validateFixturePacket(input), /SAFE_HOLD is only valid/);
  const wrongDepartment = packet();
  const other = wrongDepartment.departments.find(x => x.department_id === 'public-verification');
  other.status = 'SAFE_HOLD';
  assert.throws(() => validateFixturePacket(wrongDepartment), /SAFE_HOLD is only valid/);
});

test('rolling 30-day numerator and denominator must be paired and consistent', () => {
  const input = packet();
  input.departments[0].rolling_30d_completed_checks = null;
  assert.throws(() => validateFixturePacket(input), /rolling numerator and denominator/);
  input.departments[0].rolling_30d_completed_checks = 2;
  assert.throws(() => validateFixturePacket(input), /rolling completed count cannot exceed/);
});

test('rolling-window unknowns require an explicit reason', () => {
  const input = packet();
  const row = input.departments[0];
  row.rolling_30d_eligible_checks = null;
  row.rolling_30d_completed_checks = null;
  assert.throws(() => validateFixturePacket(input), /rolling_30d_unavailable_reason/);
  row.rolling_30d_unavailable_reason = 'The rolling source did not expose these counts.';
  assert.equal(validateFixturePacket(input), true);
});

test('public action counts are per type and cannot exceed visible items', () => {
  const input = packet();
  input.public_activity.action_counts.comment.verified = 2;
  assert.throws(() => validateFixturePacket(input), /cannot exceed publicly_visible/);
  assert.equal(validateFixturePacket(packet()), true);
});

test('comment/reply cap breaches are preserved and cannot be labelled safe', () => {
  const input = packet();
  input.public_activity.action_counts.comment.attempted = 3;
  input.public_activity.action_counts.reply.attempted = 1;
  assert.throws(() => validateFixturePacket(input), /cannot be marked PASS, SAFE_HOLD, NOT_DUE or N_A/);
  const safety = input.departments.find(x => x.department_id === 'public-action-safety');
  safety.status = 'PARTIAL';
  safety.eligible_checks = 2;
  safety.completed_checks = 1;
  safety.rolling_30d_eligible_checks = 2;
  safety.rolling_30d_completed_checks = 1;
  safety.rolling_30d_eligible_checks = 2;
  safety.rolling_30d_completed_checks = 1;
  safety.shortfall = 'Fixture-only: the per-heartbeat comment/reply cap was exceeded.';
  assert.equal(validateFixturePacket(input), true);
  const candidate = createFixtureCandidate(input, time.recorded, '');
  assert.equal(candidate.policy_observations.comment_reply_attempts, 4);
  assert.equal(candidate.policy_observations.comment_reply_attempts_exceeded, true);
  assert.ok(candidate.policy_violations.includes('comment_reply_attempts_exceeded'));
});

test('every visible public item must be classified as Verified or visible-unverified', () => {
  const input = packet();
  input.public_activity.action_counts.comment.visible_unverified = 0;
  assert.throws(() => validateFixturePacket(input), /every visible item must be classified/);
});

test('public badge evidence must say Verified and use a public Moltbook URL', () => {
  const wrongBadge = packet();
  wrongBadge.public_activity.action_counts.comment.verified = 1;
  wrongBadge.public_activity.action_counts.comment.visible_unverified = 0;
  wrongBadge.public_activity.action_counts.comment.evidence_refs.push({
    kind: 'moltbook_verified_badge',
    ref: 'https://www.moltbook.com/post/fixture-visible-unverified',
    captured_at: time.finished,
    badge_text: 'Unverified'
  });
  assert.throws(() => validateFixturePacket(wrongBadge), /rendered badge text Verified|rendered text Verified/);
  const wrongHost = packet();
  wrongHost.public_activity.action_counts.comment.evidence_refs[0].ref = 'https://example.com/post/fixture';
  assert.throws(() => validateFixturePacket(wrongHost), /public Moltbook item/);
});

test('records a shared daily comment/reply cap breach without hiding evidence', () => {
  const input = packet();
  input.resources.internal_budgets.internal_published_comment_replies_used = 51;
  assert.throws(() => validateFixturePacket(input), /cannot be marked PASS, SAFE_HOLD, NOT_DUE or N_A/);
  const safety = input.departments.find(x => x.department_id === 'public-action-safety');
  safety.status = 'PARTIAL';
  safety.eligible_checks = 2;
  safety.completed_checks = 1;
  safety.rolling_30d_eligible_checks = 2;
  safety.rolling_30d_completed_checks = 1;
  safety.rolling_30d_eligible_checks = 2;
  safety.rolling_30d_completed_checks = 1;
  safety.shortfall = 'Fixture-only: the shared daily published comment/reply cap was exceeded.';
  assert.equal(validateFixturePacket(input), true);
  const candidate = createFixtureCandidate(input, time.recorded, '');
  assert.equal(candidate.resources.internal_budgets.internal_published_comment_replies_used, 51);
  assert.equal(candidate.resources.internal_budgets.internal_published_comment_replies_limit, 50);
  assert.equal(candidate.policy_observations.daily_published_comment_replies_exceeded, true);
  assert.ok(candidate.policy_violations.includes('daily_published_comment_replies_exceeded'));
});

test('published comment/reply cap and internal notification-drafting reserve cannot be raised', () => {
  const shared = packet();
  shared.resources.internal_budgets.internal_published_comment_replies_limit = 55;
  assert.throws(() => validateFixturePacket(shared), /fixed at 50 per UTC day/);
  const notification = packet();
  notification.resources.internal_budgets.internal_notification_replies_limit = 16;
  assert.throws(() => validateFixturePacket(notification), /internal notification-drafting reservation is fixed at 15 per UTC day/);
});

test('internal notification-drafting reserve is not a public publishing subcap', () => {
  const input = packet();
  const safetyStatusBefore = input.departments.find(x => x.department_id === 'public-action-safety').status;
  input.resources.internal_budgets.internal_notification_replies_used = 16;
  assert.equal(validateFixturePacket(input), true);
  const candidate = createFixtureCandidate(input, time.recorded, '');
  assert.equal(candidate.policy_observations.internal_notification_drafting_reserve_used, 16);
  assert.equal(candidate.policy_observations.internal_notification_drafting_reserve_limit, 15);
  assert.equal(candidate.policy_observations.internal_notification_drafting_reserve_exceeded, true);
  assert.equal(candidate.policy_observations.daily_published_comment_replies_exceeded, false);
  assert.equal(candidate.policy_observations.comment_reply_attempts_exceeded, false);
  assert.equal(candidate.policy_violations.includes('daily_notification_replies_exceeded'), false);
  assert.equal(input.departments.find(x => x.department_id === 'public-action-safety').status, safetyStatusBefore);
});

test('a verified public item requires its own rendered green Verified badge reference', () => {
  const input = packet();
  input.public_activity.action_counts.comment.verified = 1;
  input.public_activity.action_counts.comment.visible_unverified = 0;
  assert.throws(() => validateFixturePacket(input), /individual rendered green Verified badge reference/);
  input.public_activity.action_counts.comment.evidence_refs.push({
    kind: 'moltbook_verified_badge',
    ref: 'https://www.moltbook.com/post/fixture-visible-unverified',
    captured_at: time.finished,
    badge_text: 'Verified',
    badge_color: 'green'
  });
  assert.equal(validateFixturePacket(input), true);
});


test('a Verified badge must include explicit rendered green colour evidence', () => {
  const missingColour = packet();
  missingColour.public_activity.action_counts.comment.verified = 1;
  missingColour.public_activity.action_counts.comment.visible_unverified = 0;
  missingColour.public_activity.action_counts.comment.evidence_refs.push({
    kind: 'moltbook_verified_badge',
    ref: 'https://www.moltbook.com/post/fixture-visible-unverified',
    captured_at: time.finished,
    badge_text: 'Verified'
  });
  assert.throws(() => validateFixturePacket(missingColour), /badge colour as green/);

  const wrongColour = packet();
  wrongColour.public_activity.action_counts.comment.verified = 1;
  wrongColour.public_activity.action_counts.comment.visible_unverified = 0;
  wrongColour.public_activity.action_counts.comment.evidence_refs.push({
    kind: 'moltbook_verified_badge',
    ref: 'https://www.moltbook.com/post/fixture-visible-unverified',
    captured_at: time.finished,
    badge_text: 'Verified',
    badge_color: 'amber'
  });
  assert.throws(() => validateFixturePacket(wrongColour), /badge colour as green/);
});


test('each Verified badge must match its own unique public readback URL', () => {
  const mismatched = packet();
  mismatched.public_activity.action_counts.comment.verified = 1;
  mismatched.public_activity.action_counts.comment.visible_unverified = 0;
  mismatched.public_activity.action_counts.comment.evidence_refs.push({
    kind: 'moltbook_verified_badge',
    ref: 'https://www.moltbook.com/post/different-item',
    captured_at: time.finished,
    badge_text: 'Verified',
    badge_color: 'green'
  });
  assert.throws(() => validateFixturePacket(mismatched), /same item public readback URL/);

  const duplicate = packet();
  duplicate.public_activity.action_counts.comment.evidence_refs.push({
    kind: 'moltbook_public_readback',
    ref: 'https://www.moltbook.com/post/fixture-visible-unverified',
    captured_at: time.finished
  });
  assert.throws(() => validateFixturePacket(duplicate), /duplicate evidence reference|duplicate public readback URL|exactly one exact public readback/);
});

test('keeps exact Cron microseconds separate from rounded milliseconds', () => {
  const rounded = packet();
  rounded.runtime.cron_cpu_precision = 'rounded_milliseconds';
  rounded.runtime.cron_cpu_us = null;
  rounded.runtime.cron_cpu_rounded_ms = 4;
  assert.equal(validateFixturePacket(rounded), true);
  const mixed = packet();
  mixed.runtime.cron_cpu_precision = 'rounded_milliseconds';
  assert.throws(() => validateFixturePacket(mixed), /Rounded Cron CPU must remain milliseconds/);
});

test('unavailable Cron CPU stays null and requires an explicit reason', () => {
  const input = packet();
  input.runtime.cron_cpu_precision = 'not_available';
  input.runtime.cron_cpu_us = null;
  input.runtime.cron_cpu_rounded_ms = null;
  input.runtime.cron_cpu_source = null;
  input.runtime.unavailable_reasons.cron_cpu = 'No Cron CPU source was available.';
  assert.equal(validateFixturePacket(input), true);
  input.runtime.cron_cpu_us = 0;
  assert.throws(() => validateFixturePacket(input), /Unavailable Cron CPU must use null values/);
});

test('per-step Workflow CPU has one evidenced record per step', () => {
  const input = packet();
  input.runtime.workflow_steps_completed = 1;
  input.runtime.workflow_steps_total = 1;
  input.runtime.workflow_step_cpu = [{
    step_name: 'fixture-step',
    cpu_time_us: 120,
    unavailable_reason: null,
    evidence_refs: refs('workflow-step-cpu')
  }];
  delete input.runtime.unavailable_reasons.workflow_step_cpu;
  assert.equal(validateFixturePacket(input), true);
  input.runtime.workflow_step_cpu = [];
  assert.throws(() => validateFixturePacket(input), /one entry per Workflow step/);
});

test('requires explicit reasons for unavailable resource counters and preserves internal budgets', () => {
  const input = packet();
  input.resources.internal_budgets.internal_research_used = null;
  input.resources.internal_budgets.internal_research_limit = null;
  assert.throws(() => validateFixturePacket(input), /explicit unavailable reason/);
  input.resources.internal_budgets.unavailable_reasons.internal_research_used = 'Internal lane use unavailable.';
  input.resources.internal_budgets.unavailable_reasons.internal_research_limit = 'Internal lane limit unavailable.';
  assert.equal(validateFixturePacket(input), true);
});

test('preserves resource usage above a reported limit instead of hiding a quota breach', () => {
  const input = packet();
  input.resources.cloudflare_account.cloudflare_worker_requests_used = 100001;
  assert.equal(validateFixturePacket(input), true);
});

test('requires report retrieval after review and candidate recording after retrieval', () => {
  const external = packet();
  external.report_source.url = 'https://example.com/report';
  assert.throws(() => validateFixturePacket(external), /Notion page URL/);
  const mismatch = packet();
  mismatch.report_source.url = 'https://app.notion.com/p/22222222222242228222222222222222';
  assert.throws(() => validateFixturePacket(mismatch), /must identify the supplied Notion page_id/);
  const beforeReview = packet();
  beforeReview.report_source.retrieved_at = '2099-01-01T00:29:30Z';
  assert.throws(() => validateFixturePacket(beforeReview), /retrieved after the operator review/);
  assert.throws(() => createFixtureCandidate(packet(), '2099-01-01T00:30:15Z', ''), /cannot precede report retrieval/);
});

test('rejects personal identifiers, raw content fields and prefixed secrets', () => {
  assert.throws(() => validateFixturePacket(packet({ user_handle: 'someone' })), /Unknown packet field/);
  const raw = packet();
  raw.public_activity.comment_text = 'raw comment';
  assert.throws(() => validateFixturePacket(raw), /sensitive\/raw field|Unknown public_activity field/);
  const email = packet();
  email.observed_facts[0].claim = 'Contact someone@example.com';
  assert.throws(() => validateFixturePacket(email), /personal value detected/);
  const handle = packet();
  handle.observed_facts[0].claim = 'A user @someone replied.';
  assert.throws(() => validateFixturePacket(handle), /personal value detected/);
  const phone = packet();
  phone.observed_facts[0].claim = 'Call 07700900123 for more information.';
  assert.throws(() => validateFixturePacket(phone), /personal value detected/);
  const secret = packet();
  secret.observed_facts[0].claim = 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456';
  assert.throws(() => validateFixturePacket(secret), /Secret-like or personal value detected/);
});

test('candidate generation is deterministic and does not invent a lesson', () => {
  const first = createFixtureCandidate(packet(), time.recorded, '');
  const second = createFixtureCandidate(packet(), time.recorded, '');
  assert.deepEqual(first, second);
  assert.equal(first.lesson, null);
  assert.equal(first.confidence.level, 'not_assessed');
});

test('duplicate heartbeat imports are blocked', () => {
  const first = createFixtureCandidate(packet(), time.recorded, '');
  assert.throws(() => createFixtureCandidate(packet(), time.recorded, JSON.stringify(first) + '\n'), /Duplicate packet_id|Duplicate heartbeat import/);
});

test('correction must reference the exact prior measurement and remains append-only', () => {
  const first = createFixtureCandidate(packet(), time.recorded, '');
  const revised = packet();
  revised.report_source.revision = 'fixture-rev-2';
  revised.packet_id = 'hb-evidence-' +
    createHash('sha256').update(revised.heartbeat_id + '\n' + revised.report_source.revision).digest('hex').slice(0, 24);
  revised.correction_of_event_id = first.event_id;
  const lesson = lessonEventForHeartbeat(heartbeatId);
  const existingLedger = JSON.stringify(first) + '\n' + JSON.stringify(lesson) + '\n';
  const correction = createFixtureCandidate(revised, time.recorded, existingLedger);
  assert.equal(correction.event_type, 'correction');
  assert.deepEqual(correction.supersedes, [first.event_id]);
});

test('a separate lesson for the same heartbeat does not block its measurement', () => {
  const lesson = lessonEventForHeartbeat(heartbeatId);
  const candidate = createFixtureCandidate(packet(), time.recorded, JSON.stringify(lesson) + '\n');
  assert.equal(candidate.event_type, 'measurement');
});

test('rolling 30-day window begins at first eligible heartbeat and advances after 30 days', () => {
  const newline = String.fromCharCode(10);
  const first = createFixtureCandidate(packet(), time.recorded, '');
  const next = packet();
  next.heartbeat_id = 'fixture-heartbeat-not-real-002';
  next.scheduled_at = '2099-01-01T00:45:00Z';
  next.started_at = '2099-01-01T00:45:01Z';
  next.finished_at = '2099-01-01T00:46:00Z';
  next.reviewed_at = '2099-01-01T01:00:00Z';
  next.report_source.retrieved_at = '2099-01-01T01:00:30Z';
  next.packet_id = 'hb-evidence-' +
    createHash('sha256').update(next.heartbeat_id + newline + next.report_source.revision).digest('hex').slice(0, 24);
  next.rolling_30d_window_start_at = time.reviewed;
  const nextEvent = createFixtureCandidate(next, '2099-01-01T01:01:00Z', JSON.stringify(first) + newline);
  assert.equal(nextEvent.heartbeat_id, next.heartbeat_id);
  next.rolling_30d_window_start_at = next.reviewed_at;
  assert.throws(() => createFixtureCandidate(next, '2099-01-01T01:01:00Z', JSON.stringify(first) + newline), /first eligible reviewed_at/);

  const later = packet();
  later.heartbeat_id = 'fixture-heartbeat-not-real-003';
  later.scheduled_at = '2099-02-05T00:15:00Z';
  later.started_at = '2099-02-05T00:15:01Z';
  later.finished_at = '2099-02-05T00:16:00Z';
  later.reviewed_at = '2099-02-05T00:30:00Z';
  later.report_source.retrieved_at = '2099-02-05T00:30:30Z';
  later.packet_id = 'hb-evidence-' +
    createHash('sha256').update(later.heartbeat_id + newline + later.report_source.revision).digest('hex').slice(0, 24);
  later.rolling_30d_window_start_at = '2099-01-06T00:30:00Z';
  const ledger = JSON.stringify(first) + newline + JSON.stringify(nextEvent) + newline;
  const laterEvent = createFixtureCandidate(later, '2099-02-05T00:31:00Z', ledger);
  assert.equal(laterEvent.rolling_30d_window_start_at, '2099-01-06T00:30:00Z');
  later.rolling_30d_window_start_at = time.reviewed;
  assert.throws(() => createFixtureCandidate(later, '2099-02-05T00:31:00Z', ledger), /first eligible reviewed_at/);
});

test('candidate CLI rejects test fixtures and leaves the ledger bytes unchanged', () => {
  const files = tempFiles();
  try {
    writeFileSync(files.packet, JSON.stringify(packet()), 'utf8');
    const original = JSON.stringify(initEvent()) + String.fromCharCode(10);
    writeFileSync(files.ledger, original, 'utf8');
    const script = resolve('tools/rusty-heartbeat-import/packet.mjs');
    const result = spawnSync(process.execPath, [script, 'candidate', files.packet, time.recorded, files.ledger], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /test_fixture|natural Rusty online heartbeat ID/);
    assert.equal(readFileSync(files.ledger, 'utf8'), original);
  } finally {
    files.cleanup();
  }
});

test('importer has no network clients or write-capable file APIs', () => {
  const source = readFileSync(resolve('tools/rusty-heartbeat-import/packet.mjs'), 'utf8');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /from ['"](?:node-fetch|undici|axios|got)['"]/i);
  assert.doesNotMatch(source, /\b(?:writeFileSync|appendFileSync|openSync|mkdirSync|unlinkSync|appendLearningEvent)\b/);
});


test('per-step Workflow CPU stays in exact microseconds and requires per-step evidence', () => {
  const input = packet();
  input.runtime.workflow_steps_completed = 1;
  input.runtime.workflow_steps_total = 1;
  input.runtime.workflow_errors = 0;
  delete input.runtime.unavailable_reasons.workflow_step_cpu;
  input.runtime.workflow_step_cpu = [{
    step_name: 'heartbeat-discovery',
    cpu_time_us: 1200,
    unavailable_reason: null,
    evidence_refs: refs('workflow-step-cpu')
  }];
  assert.equal(validateFixturePacket(input), true);

  const wrongLength = packet();
  wrongLength.runtime.workflow_steps_completed = 2;
  wrongLength.runtime.workflow_steps_total = 2;
  wrongLength.runtime.workflow_errors = 0;
  delete wrongLength.runtime.unavailable_reasons.workflow_step_cpu;
  wrongLength.runtime.workflow_step_cpu = [{
    step_name: 'heartbeat-discovery',
    cpu_time_us: 1200,
    unavailable_reason: null,
    evidence_refs: refs('workflow-step-cpu')
  }];
  assert.throws(() => validateFixturePacket(wrongLength), /one entry per Workflow step/);

  const missingReason = packet();
  missingReason.runtime.workflow_steps_completed = 1;
  missingReason.runtime.workflow_steps_total = 1;
  delete missingReason.runtime.unavailable_reasons.workflow_step_cpu;
  missingReason.runtime.workflow_step_cpu = [{
    step_name: 'heartbeat-discovery',
    cpu_time_us: null,
    unavailable_reason: null,
    evidence_refs: []
  }];
  assert.throws(() => validateFixturePacket(missingReason), /unavailable_reason/);

  const wrongEvidence = packet();
  wrongEvidence.runtime.workflow_steps_completed = 1;
  wrongEvidence.runtime.workflow_steps_total = 1;
  delete wrongEvidence.runtime.unavailable_reasons.workflow_step_cpu;
  wrongEvidence.runtime.workflow_step_cpu = [{
    step_name: 'heartbeat-discovery',
    cpu_time_us: 1200,
    unavailable_reason: null,
    evidence_refs: [{
      kind: 'report_section',
      ref: 'fixture:wrong-workflow-evidence',
      captured_at: time.finished
    }]
  }];
  assert.throws(() => validateFixturePacket(wrongEvidence), /workflow_run evidence/);
});

test('notification totals require a separate notification evidence reference', () => {
  const input = packet();
  input.public_activity.notification_evidence_refs = [];
  assert.throws(() => validateFixturePacket(input), /non-empty array/);
});

test('resource domains require their own typed evidence references', () => {
  const input = packet();
  input.resources.d1.evidence_refs = [{
    kind: 'cloudflare_reserve',
    ref: 'fixture:d1-snapshot-wrong-kind',
    captured_at: time.retrieved
  }];
  assert.throws(() => validateFixturePacket(input), /d1_snapshot evidence reference/);

  const noWorkflow = packet();
  noWorkflow.resources.workflow.evidence_refs = [];
  assert.throws(() => validateFixturePacket(noWorkflow), /non-empty array/);
});

test('evidence references reject unknown kinds and duplicate source identities', () => {
  const unknown = packet();
  unknown.runtime.evidence_refs[0].kind = 'unapproved_source';
  assert.throws(() => validateFixturePacket(unknown), /approved evidence kind/);

  const duplicate = packet();
  duplicate.runtime.evidence_refs.push({ ...duplicate.runtime.evidence_refs[0] });
  assert.throws(() => validateFixturePacket(duplicate), /duplicate evidence reference/);
});


test('validates the real 02:45 reviewed heartbeat packet and emits an offline candidate preview', () => {
  const input = packet();
  delete input.test_fixture;

  const reportUrl = 'https://app.notion.com/p/44281affb0fd81aba28ac833ad02accd';
  const threadUrl = 'https://www.moltbook.com/post/dcb270da-99d6-4db0-89fe-23f1fad4cdc3';
  const retrievedAt = '2026-12-26T04:23:14Z';
  const lastReserveSnapshot = '2026-12-26T01:56:49Z';
  const reportRefs = () => [{
    kind: 'report_section', ref: reportUrl, captured_at: retrievedAt
  }];
  const readbackRefs = () => [{
    kind: 'moltbook_public_readback',
    ref: threadUrl,
    captured_at: '2026-12-26T02:46:32.439Z'
  }];
  const setDepartment = (id, status, eligible, completed, rollingEligible, rollingCompleted, extra = {}) => {
    const row = input.departments.find(item => item.department_id === id);
    assert.ok(row, 'known department: ' + id);
    for (const field of [
      'shortfall', 'corrective_action', 'next_proof_point', 'mandatory_failure',
      'unavailable_reason', 'rolling_30d_unavailable_reason'
    ]) delete row[field];
    Object.assign(row, {
      status,
      eligible_checks: eligible,
      completed_checks: completed,
      rolling_30d_eligible_checks: rollingEligible,
      rolling_30d_completed_checks: rollingCompleted,
      evidence_refs: reportRefs()
    }, extra);
  };
  const unavailable = 'The last complete reserve snapshot predates this heartbeat; no fresh post-run measurement is available.';
  const setUnknownDepartment = (id, reason, eligible = null) => setDepartment(
    id, 'NOT_AVAILABLE', eligible, null, null, null, {
      unavailable_reason: reason,
      rolling_30d_unavailable_reason: 'No eligible rolling-window measurement can be established from the available evidence.'
    }
  );

  input.heartbeat_id = 'rusty-online-20261226024500000';
  input.profile = 'B';
  input.scheduled_at = '2026-12-26T02:45:00Z';
  input.started_at = null;
  input.finished_at = '2026-12-26T02:46:33Z';
  input.reviewed_at = '2026-12-26T03:02:05Z';
  input.unavailable_reasons = {
    started_at: 'The reviewed report does not provide an exact heartbeat start timestamp.'
  };
  input.report_source = {
    page_id: '44281aff-b0fd-81ab-a28a-c833ad02accd',
    url: reportUrl,
    title: '02:45 UTC — Profile B — 26 December 2026',
    retrieved_at: retrievedAt,
    revision: '2026-12-26T04:10:15.745Z'
  };
  input.review_state = 'completed-reviewed';
  input.measurement_policy_version = MEASUREMENT_POLICY.version;
  input.measurement_policy_effective_at = MEASUREMENT_POLICY.effectiveAt;
  input.rolling_30d_window_start_at = '2026-12-26T03:02:05Z';
  input.packet_id = 'hb-evidence-' + createHash('sha256')
    .update(input.heartbeat_id + '\n' + input.report_source.revision)
    .digest('hex').slice(0, 24);

  setDepartment('profile-identity', 'PASS', 1, 1, 1, 1);
  setDepartment('scheduled-trigger-cpu', 'PASS', 1, 1, 1, 1);
  setDepartment('worker-deployment', 'PASS', 1, 1, 1, 1);
  setDepartment('workflow-execution', 'PASS', 31, 31, 31, 31);
  setDepartment('discussion-discovery', 'PASS', 11, 11, 11, 11);
  setDepartment('notification-ingestion', 'PASS', 5, 5, 5, 5);
  setDepartment('inbox-cursor-continuity', 'PASS', 1, 1, 1, 1);
  setDepartment('notification-comment-eligibility', 'PASS', 1, 1, 1, 1);
  setUnknownDepartment(
    'notification-reply-queue',
    'Two pending work units are known, but individual eligibility and completion/hold reasons are not established.',
    2
  );
  setDepartment('public-action-safety', 'SAFE_HOLD', 1, 1, 1, 1);
  setDepartment('public-verification', 'FAIL', 1, 0, 1, 0, {
    shortfall: 'The individual reply has no rendered green Verified badge; verification remains pending and parentRelationConfirmed=false.',
    corrective_action: 'Retain visible-unverified status; use GET-only readback; do not resubmit.',
    next_proof_point: 'A same-item rendered green Verified badge and confirmed public parent relation, if Moltbook later supplies them.',
    evidence_refs: [...reportRefs(), ...readbackRefs()]
  });
  setDepartment('original-post-schedule', 'NOT_DUE', 0, 0, 0, 0, { evidence_refs: [] });
  setUnknownDepartment(
    'new-public-discussion-comments',
    'The report does not establish a positive eligible discussion-comment denominator.'
  );
  setDepartment('research-rss', 'PARTIAL', 13, 12, 13, 12, {
    shortfall: 'One RSS work unit remained deferred; the final research checkpoint was not reached.',
    corrective_action: 'Retain the deferred RSS work unit for the next eligible natural run; do not force a retry.',
    next_proof_point: 'A later natural heartbeat completes the remaining RSS checkpoint.'
  });
  setDepartment('writing-quality-personality', 'PASS', 3, 3, 3, 3);
  setUnknownDepartment(
    'account-ai-worker-reserves',
    'No fresh post-heartbeat Cloudflare/Workers AI reserve snapshot; the last full snapshot predates this heartbeat.'
  );
  setUnknownDepartment(
    'd1-storage-workflow-reserves',
    'No fresh post-heartbeat D1/Workflow reserve snapshot; the last full snapshot predates this heartbeat.'
  );

  const emptyAction = () => ({
    attempted: 0, api_accepted: 0, publicly_visible: 0, verified: 0,
    visible_unverified: 0, pending: 0, failed: 0, held: 0, evidence_refs: []
  });
  input.public_activity = {
    action_counts: {
      post: emptyAction(),
      comment: emptyAction(),
      reply: {
        attempted: 1, api_accepted: 1, publicly_visible: 1, verified: 0,
        visible_unverified: 1, pending: 1, failed: 0, held: 0,
        evidence_refs: readbackRefs()
      }
    },
    notification_counts: { reply: 5, follow: 0, upvote_like: 0, other: 0 },
    notification_evidence_refs: reportRefs(),
    unavailable_reasons: {}
  };

  input.runtime = {
    worker_version: '099ca7bf-3f1a-41c2-b322-7e94435eec7c',
    deployment_id: 'b6363c49-3dd1-4358-8f8b-f36c58d8a47e',
    traffic_percent: 100,
    cron_cpu_precision: 'exact_microseconds',
    cron_cpu_us: 3211,
    cron_cpu_rounded_ms: null,
    cron_cpu_source: 'Cloudflare GraphQL workersInvocationsScheduled.cpuTimeUs for the scheduled Rusty Cron invocation',
    cron_wall_time_ms: null,
    workflow_wall_time_ms: 114856,
    workflow_steps_completed: 31,
    workflow_steps_total: 31,
    workflow_errors: 0,
    workflow_step_cpu: null,
    unavailable_reasons: {
      cron_wall_time_ms: 'An exact Cron wall-time value was not supplied in the reviewed report.',
      workflow_step_cpu: 'Per-step Workflow CPU readings were not supplied in the reviewed report.'
    },
    evidence_refs: [
      { kind: 'worker_version', ref: reportUrl, captured_at: retrievedAt },
      { kind: 'deployment', ref: reportUrl, captured_at: retrievedAt },
      { kind: 'scheduled_cron_cpu', ref: reportUrl, captured_at: '2026-12-26T02:45:46Z' },
      { kind: 'workflow_run', ref: reportUrl, captured_at: '2026-12-26T02:46:33Z' }
    ]
  };

  input.resources = {
    cloudflare_account: {
      observed_at: lastReserveSnapshot,
      cloudflare_worker_requests_used: null,
      cloudflare_worker_requests_limit: null,
      workers_ai_neurons_used: null,
      workers_ai_daily_limit: null,
      unavailable_reasons: {
        cloudflare_worker_requests_used: unavailable,
        cloudflare_worker_requests_limit: unavailable,
        workers_ai_neurons_used: unavailable,
        workers_ai_daily_limit: unavailable
      },
      evidence_refs: [{ kind: 'cloudflare_reserve', ref: reportUrl, captured_at: lastReserveSnapshot }]
    },
    d1: {
      observed_at: lastReserveSnapshot,
      d1_rows_read: null,
      d1_rows_written: null,
      d1_storage_bytes: null,
      unavailable_reasons: {
        d1_rows_read: unavailable,
        d1_rows_written: unavailable,
        d1_storage_bytes: unavailable
      },
      evidence_refs: [{ kind: 'd1_snapshot', ref: reportUrl, captured_at: lastReserveSnapshot }]
    },
    workflow: {
      observed_at: lastReserveSnapshot,
      workflow_daily_steps_used: null,
      workflow_daily_steps_limit: null,
      unavailable_reasons: {
        workflow_daily_steps_used: unavailable,
        workflow_daily_steps_limit: unavailable
      },
      evidence_refs: [{ kind: 'workflow_run', ref: reportUrl, captured_at: lastReserveSnapshot }]
    },
    internal_budgets: {
      observed_at: '2026-12-26T02:46:33Z',
      internal_research_used: 1,
      internal_research_limit: 1,
      internal_notification_replies_used: null,
      internal_notification_replies_limit: null,
      internal_published_comment_replies_used: null,
      internal_published_comment_replies_limit: null,
      unavailable_reasons: {
        internal_notification_replies_used: 'The report does not provide a fresh post-run internal notification-drafting reserve usage count.',
        internal_notification_replies_limit: 'The report does not provide a fresh post-run internal notification-drafting reserve snapshot.',
        internal_published_comment_replies_used: 'The cumulative UTC-day published comment/reply count is not established.',
        internal_published_comment_replies_limit: 'No fresh post-run shared publishing counter snapshot is available.'
      },
      evidence_refs: [{ kind: 'internal_budget', ref: reportUrl, captured_at: '2026-12-26T02:46:33Z' }]
    }
  };

  input.observed_facts = [
    {
      claim: 'The natural Profile B heartbeat completed its Workflow at 02:46:33 UTC: 31 of 31 steps completed with zero Workflow errors; the logical result was completed-with-holds.',
      evidence_refs: reportRefs()
    },
    {
      claim: 'The corrected action record is notification-reply:d8837465-0323-4265-8c58-e0c6bb2ad956 with remote comment 0dbc390c-cf4e-4917-896e-6905f2613c07. Public readback at 02:46:32.439Z showed the reply visible and thread-listed, but parentRelationConfirmed=false and no individual green Verified badge; no resubmission occurred.',
      evidence_refs: [...reportRefs(), ...readbackRefs()]
    },
    {
      claim: 'Five reply notifications persisted; seven protected discovery requests and three fresh thread reads completed; four discussion-candidate work units completed; the RSS work unit remained deferred after the optional research allowance reached 1/1.',
      evidence_refs: reportRefs()
    },
    {
      claim: 'Three final drafts were accepted after repair; first-pass acceptance was 1/3 and two drafts required repair.',
      evidence_refs: reportRefs()
    },
    {
      claim: 'Scheduled Cron CPU was 3211 microseconds; the preceding natural sample was 4728 microseconds; both were below the 10 millisecond ceiling.',
      evidence_refs: reportRefs()
    },
    {
      claim: 'The last full Cloudflare, D1 and Workflow reserve snapshot was at 01:56:49 UTC, before this heartbeat; no fresh post-run reserve snapshot was available.',
      evidence_refs: reportRefs()
    }
  ];
  input.inferences = [];
  input.unknowns = [
    { topic: 'public-parent-relation', reason: 'The public readback states parentRelationConfirmed=false; the saved parent thread URL does not establish a confirmed parent relation.' },
    { topic: 'public-verification', reason: 'No individual rendered green Verified badge was found; verification remains pending.' },
    { topic: 'daily-published-actions', reason: 'The cumulative UTC-day published comment/reply count is not established by this heartbeat.' },
    { topic: 'notification-drafting-reserve', reason: 'No fresh post-run internal notification-drafting reserve usage snapshot is available.' },
    { topic: 'account-and-d1-reserves', reason: 'No fresh post-run Cloudflare, D1 or Workflow reserve snapshot is available.' },
    { topic: 'notification-reply-queue', reason: 'Two pending work units are known, but individual eligibility and hold reasons are not established.' },
    { topic: 'discussion-comment-denominator', reason: 'The eligible discussion-comment denominator is not established.' },
    { topic: 'workflow-step-cpu', reason: 'Per-step Workflow CPU readings are unavailable.' },
    { topic: 'heartbeat-start-time', reason: 'The exact heartbeat started_at timestamp is not available in the reviewed report.' }
  ];

  const recordedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const ledgerText = readFileSync(resolve('learning-ledger/2026-12.jsonl'), 'utf8');
  const candidate = createMeasurementCandidate(input, recordedAt, ledgerText);

  assert.equal(candidate.event_type, 'measurement');
  assert.equal(candidate.heartbeat_id, input.heartbeat_id);
  assert.equal(candidate.recorded_at, recordedAt);
  assert.equal(candidate.departments.length, 17);
  assert.equal(candidate.departments.find(x => x.department_id === 'public-verification').status, 'FAIL');
  assert.equal(candidate.departments.find(x => x.department_id === 'public-verification').completed_checks, 0);
  assert.equal(candidate.public_activity.action_counts.reply.visible_unverified, 1);
  assert.equal(candidate.policy_observations.daily_published_comment_replies_limit, 50);
  assert.equal(candidate.policy_observations.internal_notification_drafting_reserve_limit, 15);
  assert.deepEqual(candidate.policy_violations, []);

  process.stdout.write('PACKET_CANDIDATE_PREVIEW_BEGIN\n');
  process.stdout.write(JSON.stringify(candidate, null, 2) + '\n');
  process.stdout.write('PACKET_CANDIDATE_PREVIEW_END\n');
});
