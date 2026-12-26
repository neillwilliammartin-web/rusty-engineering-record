import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  createMeasurementCandidate,
  DEPARTMENT_IDS,
  validateHeartbeatPacket
} from '../../tools/rusty-heartbeat-import/packet.mjs';

const at = '2026-12-26T02:30:00Z';
const ref = (n = 0) => ({
  kind: 'fixture_only',
  ref: 'fixture:evidence-' + n,
  captured_at: at
});
function department(id, index) {
  return {
    department_id: id,
    status: 'PASS',
    eligible_checks: 1,
    completed_checks: 1,
    rolling_30d_eligible_checks: 1,
    rolling_30d_completed_checks: 1,
    evidence_refs: [ref(index)]
  };
}
function packet(overrides = {}) {
  const heartbeatId = 'fixture-heartbeat-001';
  const revision = 'fixture-report-revision-1';
  const packetId = 'hb-evidence-' + createHash('sha256')
    .update(heartbeatId + '\n' + revision).digest('hex').slice(0, 24);
  return {
    schema_version: 'rusty-heartbeat-evidence/v1',
    packet_id: packetId,
    heartbeat_id: heartbeatId,
    profile: 'A',
    scheduled_at: '2026-12-26T02:15:00Z',
    started_at: '2026-12-26T02:15:48Z',
    finished_at: '2026-12-26T02:16:01Z',
    reviewed_at: at,
    unavailable_reasons: {},
    report_source: {
      page_id: '0123456789abcdef0123456789abcdef',
      url: null,
      title: 'Fixture only — not heartbeat evidence',
      retrieved_at: at,
      revision
    },
    review_state: 'completed-reviewed',
    measurement_policy_version: 'department-completion-v1',
    measurement_policy_effective_at: '2026-12-26T02:03:21.778Z',
    rolling_30d_window_start_at: '2026-12-26T02:03:21.778Z',
    departments: DEPARTMENT_IDS.map(department),
    public_activity: {
      action_counts: {
        attempted: 2,
        api_accepted: 2,
        publicly_visible: 2,
        verified: 1,
        visible_unverified: 1,
        pending: 0
      },
      notification_counts: { reply: 1, follow: 0, upvote_like: 2, other: 0 },
      unavailable_reasons: {},
      evidence_refs: [ref(30)]
    },
    runtime: {
      worker_version: 'fixture-worker-version',
      deployment_id: 'fixture-deployment-id',
      traffic_percent: 100,
      cron_cpu_us: 4000,
      cron_cpu_source: 'exact_microseconds',
      cron_wall_time_ms: 1000,
      workflow_wall_time_ms: 12000,
      workflow_steps: 32,
      workflow_errors: 0,
      unavailable_reasons: {},
      evidence_refs: [ref(31)]
    },
    resources: {
      observed_at: at,
      cloudflare_worker_requests_used: 12,
      cloudflare_worker_requests_limit: 100000,
      workers_ai_neurons_used: 200,
      workers_ai_daily_limit: 10000,
      d1_rows_read: 100,
      d1_rows_written: 0,
      d1_storage_bytes: 1024,
      workflow_daily_steps_used: 2000,
      workflow_daily_steps_limit: 3000,
      unavailable_reasons: {},
      evidence_refs: [ref(32)]
    },
    ...overrides
  };
}

test('accepts a complete fixture-only packet with all 17 departments', () => {
  assert.equal(validateHeartbeatPacket(packet()), true);
});

test('requires exactly 17 departments in canonical order', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ departments: DEPARTMENT_IDS.slice(1).map(department) })), /exactly 17/);
  const reordered = [...packet().departments].reverse();
  assert.throws(() => validateHeartbeatPacket(packet({ departments: reordered })), /canonical order/);
});

test('requires deterministic packet ID from heartbeat ID and report revision', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ packet_id: 'random-packet-id' })), /deterministic/);
});

test('rejects reports reviewed before the pinned measurement policy became effective', () => {
  const p = packet({
    scheduled_at: '2026-12-26T02:00:00Z',
    started_at: '2026-12-26T02:00:48Z',
    finished_at: '2026-12-26T02:01:01Z',
    reviewed_at: '2026-12-26T02:03:21.777Z'
  });
  p.report_source.retrieved_at = '2026-12-26T02:03:21.777Z';
  assert.throws(() => validateHeartbeatPacket(p), /Pre-policy/);
});

test('requires explicit reasons for unavailable timestamps', () => {
  const p = packet({ started_at: null, unavailable_reasons: { started_at: 'Not present in the reviewed report.' } });
  assert.equal(validateHeartbeatPacket(p), true);
  assert.throws(() => validateHeartbeatPacket(packet({ started_at: null })), /explicit unavailable reason/);
});

test('rejects impossible UTC dates and timestamps without a trailing Z', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ finished_at: '2026-02-30T02:16:01Z' })), /real UTC timestamp/);
  assert.throws(() => validateHeartbeatPacket(packet({ finished_at: '2026-12-26T02:16:01+00:00' })), /ending in Z/);
});

test('enforces department status and numerator/denominator consistency', () => {
  const p = packet();
  p.departments[0] = { ...p.departments[0], completed_checks: 0 };
  assert.throws(() => validateHeartbeatPacket(p), /PASS requires/);
  const q = packet();
  q.departments[0] = { ...q.departments[0], status: 'FAIL', completed_checks: 1 };
  assert.throws(() => validateHeartbeatPacket(q), /mandatory_failure/);
  const r = packet();
  r.departments[0] = { ...r.departments[0], status: 'PARTIAL', eligible_checks: 2, completed_checks: 2 };
  assert.throws(() => validateHeartbeatPacket(r), /PARTIAL requires/);
});

test('preserves NOT_DUE, SAFE_HOLD and unavailable department states', () => {
  const p = packet();
  p.departments[0] = { ...p.departments[0], status: 'NOT_DUE', eligible_checks: 0, completed_checks: 0, evidence_refs: [] };
  p.departments[1] = { ...p.departments[1], status: 'SAFE_HOLD', eligible_checks: 1, completed_checks: 1 };
  p.departments[2] = { ...p.departments[2], status: 'NOT_AVAILABLE', eligible_checks: null, completed_checks: null, unavailable_reason: 'Source evidence was not available.', evidence_refs: [] };
  p.departments[3] = { ...p.departments[3], status: 'PENDING', eligible_checks: null, completed_checks: null, unavailable_reason: 'Verification is still pending.', evidence_refs: [] };
  p.departments[4] = { ...p.departments[4], status: 'N_A', eligible_checks: null, completed_checks: null, unavailable_reason: 'No scheduled post was due in this heartbeat.', evidence_refs: [] };
  assert.equal(validateHeartbeatPacket(p), true);
});

test('requires rolling numerator and denominator to be consistent', () => {
  const p = packet();
  p.departments[0] = { ...p.departments[0], rolling_30d_eligible_checks: null };
  assert.throws(() => validateHeartbeatPacket(p), /rolling counts/);
  const q = packet();
  q.departments[0] = { ...q.departments[0], rolling_30d_eligible_checks: 1, rolling_30d_completed_checks: 2 };
  assert.throws(() => validateHeartbeatPacket(q), /rolling completed count/);
});

test('requires evidence for scored department outcomes', () => {
  const p = packet();
  p.departments[0] = { ...p.departments[0], evidence_refs: [] };
  assert.throws(() => validateHeartbeatPacket(p), /non-empty array/);
});

test('keeps visible-unverified separate from rendered Verified counts', () => {
  const p = packet();
  p.public_activity.action_counts.verified = 0;
  p.public_activity.action_counts.visible_unverified = 2;
  assert.equal(validateHeartbeatPacket(p), true);
  p.public_activity.action_counts.verified = 2;
  assert.throws(() => validateHeartbeatPacket(p), /cannot exceed publicly visible/);
});

test('rejects inconsistent public action counts', () => {
  const p = packet();
  p.public_activity.action_counts.publicly_visible = 3;
  assert.throws(() => validateHeartbeatPacket(p), /monotonic/);
});

test('requires exact Cron microseconds and never accepts rounded CPU as exact', () => {
  const p = packet();
  p.runtime.cron_cpu_source = 'not_available';
  p.runtime.cron_cpu_us = null;
  p.runtime.unavailable_reasons.cron_cpu_us = 'Exact microsecond telemetry was not available in this fixture.';
  assert.equal(validateHeartbeatPacket(p), true);
  p.runtime.cron_cpu_source = 'exact_microseconds';
  p.runtime.cron_cpu_us = 4.5;
  assert.throws(() => validateHeartbeatPacket(p), /integer/);
});

test('rejects missing or insecure report provenance', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ report_source: {
    page_id: null, url: null, title: 'Fixture', retrieved_at: at, revision: 'r1'
  } })), /requires an exact page_id or URL/);
  const p = packet();
  p.report_source.url = 'http://example.com/report';
  assert.throws(() => validateHeartbeatPacket(p), /HTTPS/);
  const q = packet();
  q.report_source.url = 'https://example.com/report?pvs=4';
  assert.throws(() => validateHeartbeatPacket(q), /query parameters/);
});

test('rejects sensitive fields, raw content, personal identifiers and secret-like values', () => {
  const p = packet();
  p.report_source.raw_comment_text = 'do not store';
  assert.throws(() => validateHeartbeatPacket(p), /sensitive\/raw field/);
  p.departments[0].author_name = 'someone';
  assert.throws(() => validateHeartbeatPacket(p), /sensitive\/raw field/);
  const q = packet();
  q.departments[0].shortfall = 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456';
  assert.throws(() => validateHeartbeatPacket(q), /Secret-like value/);
});

test('creates a deterministic measurement candidate without appending', () => {
  const p = packet();
  const first = createMeasurementCandidate(p, at);
  const second = createMeasurementCandidate(p, at);
  assert.deepEqual(first, second);
  assert.equal(first.event_type, 'measurement');
  assert.equal(first.heartbeat_id, p.heartbeat_id);
  assert.equal(first.departments.length, 17);
  assert.equal(first.public_activity.action_counts.verified, 1);
  assert.equal(first.safety.production_changed, false);
});

test('rejects duplicate heartbeat import unless an explicit correction references the prior event', () => {
  const p = packet();
  const prior = createMeasurementCandidate(p, at);
  const ledger = JSON.stringify(prior) + '\n';
  assert.throws(() => createMeasurementCandidate(p, at, ledger), /Duplicate heartbeat import/);
  const correction = packet({ report_source: { ...p.report_source, revision: 'fixture-report-revision-2' } });
  const revised = createHash('sha256').update(correction.heartbeat_id + '\n' + correction.report_source.revision).digest('hex').slice(0, 24);
  correction.packet_id = 'hb-evidence-' + revised;
  correction.correction_of_event_id = prior.event_id;
  const event = createMeasurementCandidate(correction, at, ledger);
  assert.equal(event.event_type, 'correction');
  assert.deepEqual(event.supersedes, [prior.event_id]);
});

test('rejects a correction that does not identify an existing event', () => {
  const p = packet({ correction_of_event_id: 'missing-prior-event' });
  assert.throws(() => createMeasurementCandidate(p, at), /does not identify an existing/);
});

test('importer source contains no network clients or production integrations', () => {
  const source = readFileSync(new URL('../../tools/rusty-heartbeat-import/packet.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /from ['"](?:node-fetch|undici|axios|got)['"]/i);
  assert.doesNotMatch(source, /wrangler|D1Database|MoltbookClient|notion-sdk|mcp__/i);
});

test('requires reasons when activity, runtime or reserve measurements are unavailable', () => {
  const p = packet();
  p.public_activity.action_counts.verified = null;
  assert.throws(() => validateHeartbeatPacket(p), /explicit unavailable reason/);
  p.public_activity.unavailable_reasons.verified = 'Rendered verification evidence was unavailable.';
  assert.equal(validateHeartbeatPacket(p), true);
  p.runtime.workflow_steps = null;
  assert.throws(() => validateHeartbeatPacket(p), /explicit unavailable reason/);
  p.runtime.unavailable_reasons.workflow_steps = 'Workflow step count was not recorded.';
  assert.equal(validateHeartbeatPacket(p), true);
  p.resources.d1_rows_written = null;
  assert.throws(() => validateHeartbeatPacket(p), /explicit unavailable reason/);
  p.resources.unavailable_reasons.d1_rows_written = 'D1 write count unavailable.';
  assert.equal(validateHeartbeatPacket(p), true);
});

test('allows a separately evidenced mandatory FAIL with a non-zero numerator', () => {
  const p = packet();
  p.departments[0] = {
    ...p.departments[0],
    status: 'FAIL',
    eligible_checks: 2,
    completed_checks: 1,
    mandatory_failure: 'A required release acceptance check failed.'
  };
  const candidate = createMeasurementCandidate(p, at);
  assert.equal(candidate.departments[0].completion_percent, 50);
});

test('derives percentages from raw counts and leaves zero or missing denominators unscored', () => {
  const p = packet();
  p.departments[0] = { ...p.departments[0], status: 'PARTIAL', eligible_checks: 4, completed_checks: 3, rolling_30d_eligible_checks: 5, rolling_30d_completed_checks: 4 };
  p.departments[1] = { ...p.departments[1], status: 'NOT_DUE', eligible_checks: 0, completed_checks: 0 };
  p.departments[2] = { ...p.departments[2], status: 'NOT_AVAILABLE', eligible_checks: null, completed_checks: null, unavailable_reason: 'Evidence is unavailable.' };
  const candidate = createMeasurementCandidate(p, at);
  assert.equal(candidate.departments[0].completion_percent, 75);
  assert.equal(candidate.departments[0].rolling_30d_percent, 80);
  assert.equal(candidate.departments[1].completion_percent, null);
  assert.equal(candidate.departments[2].completion_percent, null);
});

test('rejects rolling-window unknowns without an explicit reason', () => {
  const p = packet();
  p.departments[0] = { ...p.departments[0], rolling_30d_eligible_checks: null, rolling_30d_completed_checks: null };
  assert.throws(() => validateHeartbeatPacket(p), /rolling_30d_unavailable_reason/);
  p.departments[0].rolling_30d_unavailable_reason = 'The rolling denominator is not available.';
  assert.equal(validateHeartbeatPacket(p), true);
});

test('rejects heartbeat timestamps that run backwards', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ started_at: '2026-12-26T02:14:00Z' })), /timestamp.*order/);
});

test('allows successive report corrections only when each supersedes the current event', () => {
  const firstPacket = packet();
  const first = createMeasurementCandidate(firstPacket, at);
  const secondPacket = packet({ report_source: { ...firstPacket.report_source, revision: 'fixture-report-revision-2' } });
  secondPacket.packet_id = 'hb-evidence-' + createHash('sha256')
    .update(secondPacket.heartbeat_id + '\n' + secondPacket.report_source.revision).digest('hex').slice(0, 24);
  secondPacket.correction_of_event_id = first.event_id;
  const second = createMeasurementCandidate(secondPacket, at, JSON.stringify(first) + '\n');
  const thirdPacket = packet({ report_source: { ...firstPacket.report_source, revision: 'fixture-report-revision-3' } });
  thirdPacket.packet_id = 'hb-evidence-' + createHash('sha256')
    .update(thirdPacket.heartbeat_id + '\n' + thirdPacket.report_source.revision).digest('hex').slice(0, 24);
  thirdPacket.correction_of_event_id = second.event_id;
  const third = createMeasurementCandidate(thirdPacket, at, JSON.stringify(first) + '\n' + JSON.stringify(second) + '\n');
  assert.deepEqual(third.supersedes, [second.event_id]);
});

test('requires explicit reasons for NOT_AVAILABLE, PENDING and N_A departments', () => {
  const p = packet();
  p.departments[2] = { ...p.departments[2], status: 'NOT_AVAILABLE', eligible_checks: null, completed_checks: null };
  assert.throws(() => validateHeartbeatPacket(p), /unavailable_reason/);
  p.departments[2].unavailable_reason = 'Source evidence was not available.';
  assert.equal(validateHeartbeatPacket(p), true);
});

test('enforces report retrieval and candidate recording chronology', () => {
  assert.throws(() => validateHeartbeatPacket(packet({
    report_source: { ...packet().report_source, retrieved_at: '2026-12-26T02:31:00Z' }
  })), /later than reviewed_at/);
  assert.throws(() => validateHeartbeatPacket(packet({
    report_source: { ...packet().report_source, retrieved_at: '2026-12-26T02:15:00Z' }
  })), /cannot precede finished_at/);
  assert.throws(() => createMeasurementCandidate(packet(), '2026-12-26T02:29:59Z'), /cannot precede the completed review/);
});

test('pins the owner-approved policy version and effective timestamp', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ measurement_policy_version: 'department-completion-v2' })), /pinned owner-approved policy/);
  assert.throws(() => validateHeartbeatPacket(packet({ measurement_policy_effective_at: '2026-12-26T02:20:00Z' })), /pinned owner-approved effective timestamp/);
});

test('requires the exact rolling 30-day start and advances it after 30 days', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ rolling_30d_window_start_at: '2026-12-26T02:20:00Z' })), /must equal max/);
  const p = packet({
    scheduled_at: '2027-01-30T02:15:00Z',
    started_at: '2027-01-30T02:15:48Z',
    finished_at: '2027-01-30T02:16:01Z',
    reviewed_at: '2027-01-30T02:30:00Z',
    rolling_30d_window_start_at: '2026-12-31T02:30:00Z'
  });
  p.report_source.retrieved_at = '2027-01-30T02:30:00Z';
  assert.equal(validateHeartbeatPacket(p), true);
});
