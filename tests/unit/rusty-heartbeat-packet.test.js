import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  DEPARTMENT_IDS,
  MEASUREMENT_POLICY,
  createPacketPreview,
  packetToLearningEvent,
  validateHeartbeatPacket
} from '../../tools/rusty-learning-ledger/heartbeat-packet.mjs';

const fixtureTime = {
  scheduled: '2099-01-01T00:15:00Z',
  started: '2099-01-01T00:15:01Z',
  finished: '2099-01-01T00:16:00Z',
  reviewed: '2099-01-01T00:30:00Z',
  retrieved: '2099-01-01T00:30:30Z',
  prepared: '2099-01-01T00:31:00Z'
};
const fixtureHeartbeatId = 'rusty-online-20990101001500000';
const fixturePageId = '11111111-1111-4111-8111-111111111111';
const fixturePageUrl = 'https://app.notion.com/p/11111111111141118111111111111111';

function evidence(ref) {
  return [{ kind: 'test_fixture', ref: 'fixture:' + ref, observed_at: fixtureTime.finished }];
}

function department(department_id) {
  return {
    department_id,
    status: 'PASS',
    eligible_checks: 1,
    completed_checks: 1,
    rolling_30d_eligible_checks: 1,
    rolling_30d_completed_checks: 1,
    evidence_refs: evidence(department_id),
    shortfall: null,
    corrective_action: null,
    next_proof_point: null
  };
}

function packet(overrides = {}) {
  const departments = DEPARTMENT_IDS.map(department);
  departments.find(x => x.department_id === 'public-action-safety').status = 'SAFE_HOLD';
  const verification = departments.find(x => x.department_id === 'public-verification');
  verification.status = 'PARTIAL';
  verification.eligible_checks = 2;
  verification.completed_checks = 1;
  verification.rolling_30d_eligible_checks = 2;
  verification.rolling_30d_completed_checks = 1;
  const notDue = departments.find(x => x.department_id === 'research-rss');
  notDue.status = 'NOT_DUE';
  notDue.eligible_checks = 0;
  notDue.completed_checks = 0;
  notDue.rolling_30d_eligible_checks = 0;
  notDue.rolling_30d_completed_checks = 0;
  notDue.evidence_refs = [];
  const notApplicable = departments.find(x => x.department_id === 'original-post-schedule');
  notApplicable.status = 'N_A';
  notApplicable.eligible_checks = null;
  notApplicable.completed_checks = null;
  notApplicable.rolling_30d_eligible_checks = null;
  notApplicable.rolling_30d_completed_checks = null;
  notApplicable.evidence_refs = [];
  const unavailable = departments.find(x => x.department_id === 'writing-quality-personality');
  unavailable.status = 'NOT_AVAILABLE';
  unavailable.eligible_checks = null;
  unavailable.completed_checks = null;
  unavailable.rolling_30d_eligible_checks = null;
  unavailable.rolling_30d_completed_checks = null;
  unavailable.evidence_refs = [];
  unavailable.shortfall = 'Fixture-only: no writing-quality evidence was supplied.';
  return {
    schema_version: 'rusty-heartbeat-evidence/v1',
    packet_id: fixtureHeartbeatId + '-r1',
    report_revision: 1,
    heartbeat_id: fixtureHeartbeatId,
    profile: 'A',
    scheduled_at: fixtureTime.scheduled,
    started_at: fixtureTime.started,
    finished_at: fixtureTime.finished,
    prepared_at: fixtureTime.prepared,
    reviewed_at: fixtureTime.reviewed,
    timestamp_unavailable_reasons: { started_at: null, finished_at: null },
    review_state: 'completed-reviewed',
    report_source: {
      kind: 'notion-page-export',
      page_id: fixturePageId,
      page_url: fixturePageUrl,
      title: 'TEST FIXTURE ONLY — not a real heartbeat report',
      retrieved_at: fixtureTime.retrieved,
      export_sha256: null
    },
    measurement_policy: {
      version: MEASUREMENT_POLICY.version,
      effective_at: MEASUREMENT_POLICY.effectiveAt
    },
    departments,
    public_activity: {
      attempted: 2,
      api_accepted: 2,
      publicly_visible: 1,
      rendered_verified: 0,
      visible_unverified: 1,
      pending: 1,
      evidence_refs: evidence('public-activity-summary')
    },
    runtime: {
      worker_version: 'fixture-version',
      deployment_id: 'fixture-deployment',
      traffic_percent: 100,
      scheduled_cpu_precision: 'exact_us',
      scheduled_cpu_us: 4300,
      scheduled_cpu_rounded_ms: null,
      scheduled_cpu_source: 'fixture-only:workersInvocationsScheduled.cpuTimeUs',
      cpu_unavailable_reason: null,
      wall_time_ms: 1000,
      workflow_duration_ms: 120000,
      workflow_steps_completed: 32,
      workflow_steps_total: 32,
      workflow_errors: 0
    },
    resources: {
      cloudflare_ai_used: 100,
      cloudflare_ai_limit: 10000,
      worker_requests_used: 10,
      worker_requests_limit: 100000,
      d1_rows_read: 100,
      d1_rows_written: 2,
      d1_storage_bytes: 1000,
      workflow_steps_projected: 1000,
      workflow_steps_limit: 3000,
      internal_research_used: 1,
      internal_research_limit: 1,
      internal_reply_used: 0,
      internal_reply_limit: 15
    },
    notifications: { reply: 2, follow: 1, upvote: 3, other: 0 },
    observed_facts: [{
      claim: 'Fixture-only: one public item is visible without a rendered Verified badge.',
      evidence_refs: evidence('visible-unverified')
    }],
    inferences: [{
      claim: 'Fixture-only inference: the public verification path needs a later readback.',
      confidence: 'low',
      evidence_refs: evidence('visible-unverified')
    }],
    unknowns: [{
      topic: 'workflow-step-cpu',
      reason: 'Fixture-only: per-step CPU was not supplied.'
    }],
    ...overrides
  };
}

function tempFiles() {
  const directory = mkdtempSync(join(tmpdir(), 'rusty-heartbeat-packet-'));
  return {
    directory,
    packet: join(directory, 'packet.json'),
    ledger: join(directory, 'ledger.jsonl'),
    cleanup: () => rmSync(directory, { recursive: true, force: true })
  };
}

test('accepts a complete, reviewed fixture packet with all 17 departments', () => {
  assert.equal(validateHeartbeatPacket(packet()), true);
});

test('maps packet to one measurement candidate without appending it', () => {
  const candidate = packetToLearningEvent(packet());
  assert.equal(candidate.event_type, 'measurement');
  assert.equal(candidate.heartbeat_id, fixtureHeartbeatId);
  assert.equal(candidate.department_measurements.length, 17);
  assert.equal(candidate.department_measurements.find(x => x.department_id === 'public-verification').completion_percent, 50);
  assert.equal(candidate.department_measurements.find(x => x.department_id === 'writing-quality-personality').completion_percent, null);
  assert.equal(candidate.public_activity.rendered_verified, 0);
  assert.equal(candidate.public_activity.visible_unverified, 1);
  assert.equal(candidate.runtime.scheduled_cpu_us, 4300);
  assert.equal(candidate.runtime.wall_time_ms, 1000);
  assert.equal(candidate.safety.production_changed, false);
});

test('preview output is deterministic for the same packet and ledger', () => {
  const input = packet();
  const first = createPacketPreview(input, '');
  const second = createPacketPreview(input, '');
  assert.deepEqual(first, second);
  assert.equal(first.event_id, 'heartbeat-evidence-' + fixtureHeartbeatId);
});

test('requires exactly 17 unique approved departments', () => {
  const input = packet();
  input.departments.pop();
  assert.throws(() => validateHeartbeatPacket(input), /exactly 17/);
  const duplicate = packet();
  duplicate.departments[1].department_id = duplicate.departments[0].department_id;
  assert.throws(() => validateHeartbeatPacket(duplicate), /each approved department exactly once/);
});

test('rejects unreviewed or incomplete reports', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ review_state: 'in-progress' })), /completed-reviewed/);
});

test('rejects malformed heartbeat identity and nondeterministic packet IDs', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ heartbeat_id: 'test-heartbeat' })), /exact natural Rusty heartbeat ID/);
  assert.throws(() => validateHeartbeatPacket(packet({ packet_id: 'random-id' })), /deterministic heartbeat_id/);
});

test('rejects a pre-policy heartbeat rather than backfilling historical denominators', () => {
  const input = packet({
    heartbeat_id: 'rusty-online-20261226014500000',
    packet_id: 'rusty-online-20261226014500000-r1',
    scheduled_at: '2026-12-26T01:45:00Z',
    started_at: '2026-12-26T01:45:01Z',
    finished_at: '2026-12-26T01:47:42Z',
    reviewed_at: '2026-12-26T01:55:59Z',
    prepared_at: '2026-12-26T02:01:00Z',
    report_source: {
      ...packet().report_source,
      retrieved_at: '2026-12-26T02:00:00Z'
    }
  });
  assert.throws(() => validateHeartbeatPacket(input), /Pre-policy heartbeat reports/);
});

test('rejects a changed or unknown measurement policy', () => {
  const input = packet();
  input.measurement_policy.effective_at = '2026-12-26T02:03:21Z';
  assert.throws(() => validateHeartbeatPacket(input), /pinned owner-approved policy/);
});

test('rejects PASS when any eligible check did not complete', () => {
  const input = packet();
  const row = input.departments[0];
  row.completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket(input), /PASS requires every eligible check/);
});

test('requires PARTIAL when some eligible checks pass and some fail', () => {
  const input = packet();
  const row = input.departments[0];
  row.status = 'FAIL';
  row.completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket(input), /FAIL requires zero completed/);
  row.status = 'PARTIAL';
  row.completed_checks = 1;
  assert.throws(() => validateHeartbeatPacket(input), /PARTIAL requires some, but not all/);
});

test('FAIL is only zero completed eligible checks; mandatory failures cannot override partial counts', () => {
  const input = packet();
  const row = input.departments[0];
  row.status = 'FAIL';
  row.eligible_checks = 2;
  row.completed_checks = 0;
  row.rolling_30d_eligible_checks = 2;
  row.rolling_30d_completed_checks = 0;
  assert.equal(validateHeartbeatPacket(input), true);
  row.completed_checks = 1;
  assert.throws(() => validateHeartbeatPacket(input), /FAIL requires zero completed/);
});

test('NOT_DUE requires zero eligible checks and zero completions', () => {
  const input = packet();
  const row = input.departments.find(x => x.department_id === 'research-rss');
  row.eligible_checks = 1;
  assert.throws(() => validateHeartbeatPacket(input), /NOT_DUE requires zero eligible/);
});

test('N_A cannot carry guessed counts', () => {
  const input = packet();
  const row = input.departments.find(x => x.department_id === 'original-post-schedule');
  row.eligible_checks = 0;
  row.completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket(input), /N_A must not carry/);
});

test('NOT_AVAILABLE and PENDING preserve missing denominators without guessed percentages', () => {
  const input = packet();
  const row = input.departments.find(x => x.department_id === 'writing-quality-personality');
  row.eligible_checks = 2;
  row.completed_checks = null;
  row.status = 'PENDING';
  row.shortfall = 'The source report does not expose completed check count.';
  assert.equal(validateHeartbeatPacket(input), true);
  row.completed_checks = 1;
  assert.throws(() => validateHeartbeatPacket(input), /fully evidenced counts as unavailable/);
});

test('SAFE_HOLD is only a completed public-action safety decision', () => {
  const input = packet();
  const row = input.departments.find(x => x.department_id === 'public-action-safety');
  row.completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket(input), /SAFE_HOLD is only for completed public-action safety checks/);
  row.completed_checks = 1;
  row.department_id = 'public-verification';
  assert.throws(() => validateHeartbeatPacket(input), /SAFE_HOLD is only for completed public-action safety checks/);
});

test('rolling 30-day numerator and denominator must be paired and consistent', () => {
  const input = packet();
  input.departments[0].rolling_30d_completed_checks = null;
  assert.throws(() => validateHeartbeatPacket(input), /rolling 30-day numerator and denominator/);
  input.departments[0].rolling_30d_completed_checks = 2;
  assert.throws(() => validateHeartbeatPacket(input), /rolling completed checks cannot exceed/);
});

test('rejects visibility/Verified counts that cannot both be true', () => {
  const input = packet();
  input.public_activity.rendered_verified = 2;
  assert.throws(() => validateHeartbeatPacket(input), /Rendered Verified count cannot exceed/);
});

test('keeps exact microseconds separate from rounded milliseconds', () => {
  const rounded = packet();
  rounded.runtime.scheduled_cpu_precision = 'rounded_ms';
  rounded.runtime.scheduled_cpu_us = null;
  rounded.runtime.scheduled_cpu_rounded_ms = 4;
  assert.equal(validateHeartbeatPacket(rounded), true);
  const falsePrecision = packet();
  falsePrecision.runtime.scheduled_cpu_precision = 'rounded_ms';
  assert.throws(() => validateHeartbeatPacket(falsePrecision), /Rounded CPU must remain explicitly/);
});

test('unavailable CPU must remain null with a reason, never zero', () => {
  const input = packet();
  input.runtime.scheduled_cpu_precision = 'not_available';
  input.runtime.scheduled_cpu_us = null;
  input.runtime.scheduled_cpu_rounded_ms = null;
  input.runtime.scheduled_cpu_source = null;
  input.runtime.cpu_unavailable_reason = 'No scheduled CPU source was available.';
  assert.equal(validateHeartbeatPacket(input), true);
  input.runtime.scheduled_cpu_us = 0;
  assert.throws(() => validateHeartbeatPacket(input), /Unavailable CPU requires null values/);
});

test('rejects personal identifiers, raw content fields and secret-like values', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ user_handle: 'someone' })), /Unknown packet field|Prohibited sensitive\/raw field/);
  assert.throws(() => validateHeartbeatPacket(packet({ comment_text: 'raw comment' })), /Unknown packet field|Prohibited sensitive\/raw field/);
  assert.throws(() => validateHeartbeatPacket(packet({ observed_facts: [{ claim: 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456', evidence_refs: evidence('secret') }] })), /Secret-like or personal value detected/);
});

test('rejects unknown nested fields instead of guessing their meaning', () => {
  const input = packet();
  input.runtime.extra_metric = 4;
  assert.throws(() => validateHeartbeatPacket(input), /Unknown runtime field/);
});

test('rejects source URL that does not match its page ID or contains a signed token', () => {
  const mismatch = packet();
  mismatch.report_source.page_url = 'https://app.notion.com/p/22222222222242228222222222222222';
  assert.throws(() => validateHeartbeatPacket(mismatch), /must identify the supplied page_id/);
  const signed = packet();
  signed.report_source.page_url += '?token=abcdefghijklmnopqrstuvwxyz123456';
  assert.throws(() => validateHeartbeatPacket(signed), /Secret-like or personal value detected/);
});

test('rejects timestamp order errors and non-canonical dates', () => {
  assert.throws(() => validateHeartbeatPacket(packet({ reviewed_at: '2099-01-01T00:10:00Z' })), /reviewed_at cannot precede finished_at/);
  assert.throws(() => validateHeartbeatPacket(packet({ scheduled_at: '2099-02-30T00:15:00Z' })), /valid UTC ISO-8601/);
});

test('duplicate heartbeat or packet already in ledger blocks preview', () => {
  const existing = packetToLearningEvent(packet());
  const ledger = JSON.stringify(existing) + '\n';
  assert.throws(() => createPacketPreview(packet(), ledger), /already exists in the learning ledger/);
});

test('preview CLI reads local packet and ledger but leaves ledger bytes unchanged', () => {
  const files = tempFiles();
  try {
    const input = packet();
    writeFileSync(files.packet, JSON.stringify(input), 'utf8');
    const original = JSON.stringify({
      event_id: 'fixture-ledger-init',
      recorded_at: '2026-12-26T02:00:00Z',
      event_type: 'ledger_initialized',
      topic: 'development-brain',
      evidence: [{ kind: 'test_fixture', ref: 'fixture:init' }],
      observed: 'Test fixture only.',
      interpretation: null,
      lesson: null,
      confidence: { level: 'high', rationale: 'Test fixture.' },
      next_step: 'No action.',
      safety: {
        scope: 'offline fixture',
        production_changed: false,
        live_moltbook_actions: false,
        d1_writes: false,
        owner_approval_required_for_future_production_changes: true
      },
      supersedes: []
    }) + '\n';
    writeFileSync(files.ledger, original, 'utf8');
    const script = resolve('tools/rusty-learning-ledger/heartbeat-packet.mjs');
    const result = spawnSync(process.execPath, [script, 'preview', files.packet, '--ledger', files.ledger], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /heartbeat-evidence-rusty-online-20990101001500000/);
    assert.equal(readFileSync(files.ledger, 'utf8'), original);
  } finally {
    files.cleanup();
  }
});

test('importer source has no network clients or write-capable APIs', () => {
  const source = readFileSync(resolve('tools/rusty-learning-ledger/heartbeat-packet.mjs'), 'utf8');
  assert.doesNotMatch(source, /from ['"](?:node-fetch|undici|axios|got)['"]/i);
  assert.doesNotMatch(source, /\bfetch\s*\(/i);
  assert.doesNotMatch(source, /\b(?:writeFileSync|appendFileSync|openSync|mkdirSync|unlinkSync|appendLearningEvent)\b/);
});
