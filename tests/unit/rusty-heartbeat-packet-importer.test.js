import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  DEPARTMENT_IDS,
  assertPacketNotAlreadyImported,
  buildMeasurementCandidate,
  expectedPacketId,
  prepareMeasurementCandidate,
  validateHeartbeatPacket
} from '../../tools/rusty-learning-ledger/import-heartbeat-packet.mjs';
import { validateLearningEvent } from '../../tools/rusty-learning-ledger/ledger.mjs';

const time = '2026-12-26T02:00:00Z';
const reviewed = '2026-12-26T02:02:00Z';

function ref(sourceKind, refValue) {
  return { source_kind: sourceKind, ref: refValue, captured_at: reviewed };
}

function department(id, status) {
  let eligible = 1;
  let completed = 1;
  if (status === 'PARTIAL') { eligible = 2; completed = 1; }
  if (status === 'FAIL') { eligible = 1; completed = 0; }
  if (status === 'NOT_DUE') { eligible = 0; completed = 0; }
  if (status === 'NOT_AVAILABLE' || status === 'N_A') { eligible = null; completed = null; }
  if (status === 'PENDING') { eligible = 1; completed = null; }
  return {
    department_id: id,
    status,
    eligible_checks: eligible,
    completed_checks: completed,
    rolling_30d_eligible_checks: eligible,
    rolling_30d_completed_checks: completed,
    evidence_refs: [ref('report_section', 'fixture:department:' + id)]
  };
}

function makePacket(overrides = {}) {
  const heartbeatId = 'fixture-heartbeat-not-real-001';
  const revision = 'fixture-revision-001';
  const statuses = [
    'PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD', 'NOT_DUE', 'NOT_AVAILABLE',
    'PENDING', 'N_A', 'PASS', 'PASS', 'PASS', 'PASS', 'PASS', 'PASS', 'PASS', 'PASS', 'PASS'
  ];
  const departments = DEPARTMENT_IDS.map((id, index) => department(id, statuses[index]));
  const evidence = [
    ref('heartbeat_report', 'fixture:reviewed-report'),
    ref('scheduled_cron_cpu', 'fixture:cron-cpu'),
    ref('public_readback', 'fixture:comment-readback'),
    ref('cloudflare_reserve', 'fixture:cloudflare-reserves'),
    ref('d1_snapshot', 'fixture:d1-snapshot'),
    ref('workflow_run', 'fixture:workflow-usage'),
    ref('internal_budget', 'fixture:internal-budgets')
  ];
  const packet = {
    test_fixture: true,
    schema_version: 'rusty-heartbeat-evidence/v1',
    packet_id: expectedPacketId(heartbeatId, revision),
    report_revision: revision,
    heartbeat_id: heartbeatId,
    profile: 'B',
    scheduled_at: time,
    started_at: '2026-12-26T02:00:05Z',
    finished_at: '2026-12-26T02:01:00Z',
    reviewed_at: reviewed,
    timestamp_unavailable_reasons: {},
    report_source: {
      source_kind: 'repository_report',
      url_or_id: 'fixture:report-page',
      title: 'TEST FIXTURE ONLY — not a real heartbeat report',
      retrieved_at: '2026-12-26T02:01:30Z',
      revision,
      export_sha256: 'b'.repeat(64)
    },
    review_state: 'completed-reviewed',
    measurement_policy_version: 'department-completion-100-v1',
    measurement_policy_effective_at: time,
    measurement_window_start_heartbeat_id: heartbeatId,
    measurement_window_start_reviewed_at: reviewed,
    departments,
    public_activity: {
      actions: [
        {
          action_type: 'post', attempted: 0, api_accepted: 0, publicly_visible: 0,
          verified_badge_confirmed: 0, visible_unverified: 0, pending: 0, failed: 0, held: 0,
          evidence_refs: []
        },
        {
          action_type: 'comment', attempted: 1, api_accepted: 1, publicly_visible: 1,
          verified_badge_confirmed: 0, visible_unverified: 1, pending: 0, failed: 0, held: 0,
          evidence_refs: [ref('public_readback', 'fixture:comment-readback')]
        },
        {
          action_type: 'reply', attempted: 0, api_accepted: 0, publicly_visible: 0,
          verified_badge_confirmed: 0, visible_unverified: 0, pending: 0, failed: 0, held: 0,
          evidence_refs: []
        }
      ],
      notifications: { reply: 2, follow: 1, upvote_like: 3, other: 0 }
    },
    runtime: {
      scheduled_cron_cpu_time_us: 4215,
      scheduled_cron_cpu_source_ref: 'fixture:cron-cpu',
      wall_time_ms: 1100,
      workflow_wall_time_ms: 90000,
      workflow_step_count: null,
      workflow_step_errors: 0,
      workflow_steps: null,
      workflow_steps_unavailable_reason: 'Per-step CPU and step inventory are not exposed by this fixture source.',
      worker_version_id: 'fixture-worker-version',
      deployment_id: 'fixture-deployment',
      traffic_percent: 100
    },
    resources: {
      cloudflare_account: {
        observed_at: reviewed,
        source_ref: 'fixture:cloudflare-reserves',
        metrics: [{
          metric_id: 'worker_requests', used: 12, limit: 100000, unit: 'requests',
          state: 'observed', unavailable_reason: null
        }]
      },
      d1: {
        observed_at: reviewed,
        source_ref: 'fixture:d1-snapshot',
        metrics: [{
          metric_id: 'd1_storage_bytes', used: 1024, limit: 134254592, unit: 'bytes',
          state: 'observed', unavailable_reason: null
        }]
      },
      workflow: {
        observed_at: reviewed,
        source_ref: 'fixture:workflow-usage',
        metrics: [{
          metric_id: 'workflow_daily_steps', used: 2352, limit: 3000, unit: 'steps',
          state: 'observed', unavailable_reason: null
        }]
      },
      internal_budgets: {
        observed_at: reviewed,
        source_ref: 'fixture:internal-budgets',
        metrics: [{
          metric_id: 'shared_public_actions', used: 4, limit: 50, unit: 'published-actions',
          state: 'observed', unavailable_reason: null
        }]
      }
    },
    evidence_refs: evidence,
    claims: [
      {
        epistemic_status: 'observed',
        statement: 'The reviewed fixture report records a FAIL heartbeat state.',
        confidence: 'high',
        evidence_refs: [ref('heartbeat_report', 'fixture:reviewed-report')]
      },
      {
        epistemic_status: 'unknown',
        statement: 'The older example item has no confirmed rendered badge in this fixture.',
        confidence: 'not_assessed',
        evidence_refs: []
      }
    ]
  };
  return { ...packet, ...overrides };
}

const fixturePacket = makePacket();

test('accepts a clearly labelled local test fixture with all 17 departments', () => {
  assert.equal(validateHeartbeatPacket(fixturePacket, { allowTestFixtures: true }), true);
  assert.equal(fixturePacket.departments.length, 17);
});

test('rejects test fixtures in normal import mode', () => {
  assert.throws(() => validateHeartbeatPacket(fixturePacket), /test_fixture/);
});

test('rejects fixture identity if its explicit test marker is stripped', () => {
  const { test_fixture, ...unmarked } = fixturePacket;
  assert.throws(() => validateHeartbeatPacket(unmarked), /exact natural Rusty online heartbeat ID/);
});

test('requires the report revision to match the exact source revision', () => {
  assert.throws(() => validateHeartbeatPacket({
    ...fixturePacket,
    report_source: { ...fixturePacket.report_source, revision: 'different-revision' }
  }, { allowTestFixtures: true }), /report_revision must exactly match/);
});

test('derives a stable packet ID from heartbeat ID and report revision', () => {
  assert.match(expectedPacketId('rusty-online-20261226021500000', 'report-revision-7'), /^hb-[a-f0-9]{24}$/);
  assert.equal(expectedPacketId('heartbeat-x', 'rev-1'), expectedPacketId('heartbeat-x', 'rev-1'));
  assert.notEqual(expectedPacketId('heartbeat-x', 'rev-1'), expectedPacketId('heartbeat-x', 'rev-2'));
});

test('rejects a random or mismatched packet ID', () => {
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, packet_id: 'random-packet-id' }, { allowTestFixtures: true }), /deterministic SHA-256-derived/);
});

test('rejects incomplete or unreviewed packets', () => {
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, review_state: 'in-progress' }, { allowTestFixtures: true }), /completed-reviewed/);
});

test('rejects reports reviewed before the policy-effective time', () => {
  assert.throws(() => validateHeartbeatPacket({
    ...fixturePacket,
    measurement_policy_effective_at: '2026-12-26T02:03:00Z'
  }, { allowTestFixtures: true }), /Pre-policy heartbeat reports/);
});

test('requires an explicit reason for every unavailable timestamp', () => {
  assert.throws(() => validateHeartbeatPacket({
    ...fixturePacket,
    started_at: null,
    timestamp_unavailable_reasons: {}
  }, { allowTestFixtures: true }), /timestamp_unavailable_reasons.started_at/);
});

test('rejects missing, duplicated or out-of-order department IDs', () => {
  assert.throws(() => validateHeartbeatPacket({
    ...fixturePacket,
    departments: fixturePacket.departments.slice(1)
  }, { allowTestFixtures: true }), /exactly all 17/);
  const duplicate = fixturePacket.departments.map(x => ({ ...x }));
  duplicate[1].department_id = duplicate[0].department_id;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments: duplicate }, { allowTestFixtures: true }), /canonical order/);
});

test('enforces PASS, PARTIAL and FAIL numerator/denominator consistency', () => {
  const departments = fixturePacket.departments.map(x => ({ ...x }));
  departments[0].completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments }, { allowTestFixtures: true }), /PASS requires/);
  const partial = fixturePacket.departments.map(x => ({ ...x }));
  partial[1].completed_checks = 2;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments: partial }, { allowTestFixtures: true }), /PARTIAL requires/);
  const failed = fixturePacket.departments.map(x => ({ ...x }));
  failed[2].completed_checks = 1;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments: failed }, { allowTestFixtures: true }), /FAIL requires/);
});

test('keeps NOT_DUE, NOT_AVAILABLE, PENDING, N_A and SAFE_HOLD distinct', () => {
  assert.equal(validateHeartbeatPacket(fixturePacket, { allowTestFixtures: true }), true);
  const departments = fixturePacket.departments.map(x => ({ ...x }));
  departments[4].eligible_checks = 1;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments }, { allowTestFixtures: true }), /NOT_DUE requires/);
  const notAvailable = fixturePacket.departments.map(x => ({ ...x }));
  notAvailable[5].eligible_checks = 0;
  notAvailable[5].completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments: notAvailable }, { allowTestFixtures: true }), /NOT_AVAILABLE requires/);
});

test('preserves visible-but-unverified public activity without calling it verified', () => {
  assert.equal(validateHeartbeatPacket(fixturePacket, { allowTestFixtures: true }), true);
  const comment = fixturePacket.public_activity.actions[1];
  assert.equal(comment.publicly_visible, 1);
  assert.equal(comment.visible_unverified, 1);
  assert.equal(comment.verified_badge_confirmed, 0);
});

test('requires one readback and one rendered-badge reference per public item', () => {
  const verified = {
    ...fixturePacket.public_activity.actions[1],
    verified_badge_confirmed: 1,
    visible_unverified: 0,
    evidence_refs: [
      ref('public_readback', 'fixture:comment-readback'),
      ref('public_verified_badge', 'fixture:comment-badge')
    ]
  };
  const validActivity = {
    ...fixturePacket.public_activity,
    actions: [fixturePacket.public_activity.actions[0], verified, fixturePacket.public_activity.actions[2]]
  };
  assert.equal(validateHeartbeatPacket({ ...fixturePacket, public_activity: validActivity }, { allowTestFixtures: true }), true);

  const twoVerified = {
    ...verified,
    attempted: 2,
    api_accepted: 2,
    publicly_visible: 2,
    verified_badge_confirmed: 2,
    evidence_refs: [
      ref('public_readback', 'fixture:comment-readback'),
      ref('public_readback', 'fixture:comment-readback-2'),
      ref('public_verified_badge', 'fixture:comment-badge')
    ]
  };
  const insufficientBadgeActivity = {
    ...fixturePacket.public_activity,
    actions: [fixturePacket.public_activity.actions[0], twoVerified, fixturePacket.public_activity.actions[2]]
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, public_activity: insufficientBadgeActivity }, { allowTestFixtures: true }), /every verified item/);

  const twoVisible = {
    ...fixturePacket.public_activity.actions[1],
    attempted: 2,
    api_accepted: 2,
    publicly_visible: 2,
    visible_unverified: 2,
    evidence_refs: [ref('public_readback', 'fixture:comment-readback')]
  };
  const insufficientReadbackActivity = {
    ...fixturePacket.public_activity,
    actions: [fixturePacket.public_activity.actions[0], twoVisible, fixturePacket.public_activity.actions[2]]
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, public_activity: insufficientReadbackActivity }, { allowTestFixtures: true }), /every publicly visible item/);
});

test('requires exact Cron CPU microseconds to have a matching evidence reference', () => {
  const runtime = { ...fixturePacket.runtime, scheduled_cron_cpu_source_ref: 'missing:cpu-ref' };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, runtime }, { allowTestFixtures: true }), /matching evidence reference/);
  const roundedOnly = { ...fixturePacket.runtime, scheduled_cron_cpu_time_us: null, scheduled_cron_cpu_source_ref: null };
  assert.equal(validateHeartbeatPacket({ ...fixturePacket, runtime: roundedOnly }, { allowTestFixtures: true }), true);
});

test('rejects unsupported evidence source kinds and unproven resource snapshots', () => {
  const evidence = fixturePacket.evidence_refs.map(x => ({ ...x }));
  evidence[0].source_kind = 'private_inbox';
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, evidence_refs: evidence }, { allowTestFixtures: true }), /not an approved evidence kind/);
  const resources = {
    ...fixturePacket.resources,
    internal_budgets: { ...fixturePacket.resources.internal_budgets, source_ref: 'unreferenced:budget-source' }
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, resources }, { allowTestFixtures: true }), /observed values require/);
});

test('keeps Cloudflare, D1, Workflow and internal budgets in separate domains', () => {
  assert.equal(validateHeartbeatPacket(fixturePacket, { allowTestFixtures: true }), true);
  const cloudflareInternal = {
    ...fixturePacket.resources,
    cloudflare_account: {
      ...fixturePacket.resources.cloudflare_account,
      metrics: [{
        metric_id: 'shared_public_actions', used: 4, limit: 50, unit: 'actions',
        state: 'observed', unavailable_reason: null
      }]
    }
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, resources: cloudflareInternal }, { allowTestFixtures: true }), /unsupported or duplicated/);

  const cloudflareD1 = {
    ...fixturePacket.resources,
    cloudflare_account: {
      ...fixturePacket.resources.cloudflare_account,
      metrics: [{
        metric_id: 'd1_storage_bytes', used: 1024, limit: 134254592, unit: 'bytes',
        state: 'observed', unavailable_reason: null
      }]
    }
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, resources: cloudflareD1 }, { allowTestFixtures: true }), /unsupported or duplicated/);

  const d1Workflow = {
    ...fixturePacket.resources,
    d1: {
      ...fixturePacket.resources.d1,
      metrics: [{
        metric_id: 'workflow_daily_steps', used: 2352, limit: 3000, unit: 'steps',
        state: 'observed', unavailable_reason: null
      }]
    }
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, resources: d1Workflow }, { allowTestFixtures: true }), /unsupported or duplicated/);
});

test('rejects sensitive fields, raw content, prefixed secrets, signed URLs and phone values', () => {
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, api_key: 'secret' }, { allowTestFixtures: true }), /unsupported field/);
  for (const statement of [
    'api_key=abcdefghijklmnopqrstuvwxyz123456',
    'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456',
    'https://example.invalid/path?token=abcdefghijklmnopqrstuvwxyz123456',
    'Contact number +44 7700 900123'
  ]) {
    const claims = [{
      epistemic_status: 'observed',
      statement,
      confidence: 'high',
      evidence_refs: [ref('heartbeat_report', 'fixture:report')]
    }];
    assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, claims }, { allowTestFixtures: true }), /prohibited personal or secret-like content/);
  }
  const actions = fixturePacket.public_activity.actions.map((action, index) => index === 1
    ? { ...action, comment_text: 'raw comment body' }
    : action);
  assert.throws(() => validateHeartbeatPacket({
    ...fixturePacket,
    public_activity: { ...fixturePacket.public_activity, actions }
  }, { allowTestFixtures: true }), /unsupported field/);
});

test('builds a valid review-required measurement candidate without adding lessons', () => {
  const packetSha = createHash('sha256').update(JSON.stringify(fixturePacket)).digest('hex');
  const event = buildMeasurementCandidate(fixturePacket, reviewed, packetSha, { allowTestFixtures: true });
  assert.equal(validateLearningEvent(event), true);
  assert.equal(event.event_type, 'measurement');
  assert.equal(event.topic, 'heartbeat-scorecard');
  assert.equal(event.candidate_state, 'review_required');
  assert.equal(event.packet_id, fixturePacket.packet_id);
  assert.equal(event.lesson, null);
  assert.equal(event.interpretation, null);
  assert.equal(event.department_measurements.length, 17);
  assert.ok(event.evidence.some(item => item.kind === 'repository_report' && item.ref === 'fixture:report-page'));
});

test('rejects a packet or heartbeat already present in the ledger', () => {
  const packetSha = 'c'.repeat(64);
  const event = buildMeasurementCandidate(fixturePacket, reviewed, packetSha, { allowTestFixtures: true });
  const ledger = JSON.stringify(event) + '\n';
  assert.throws(() => assertPacketNotAlreadyImported(fixturePacket, ledger), /Duplicate packet_id/);
  const revised = makePacket({
    report_revision: 'fixture-revision-002',
    report_source: { ...fixturePacket.report_source, revision: 'fixture-revision-002' }
  });
  revised.packet_id = expectedPacketId(revised.heartbeat_id, revised.report_revision);
  assert.throws(() => assertPacketNotAlreadyImported(revised, ledger), /heartbeat_id already/);
});

test('candidate preparation is read-only and leaves existing ledger bytes unchanged', () => {
  const original = '';
  const packetSha = createHash('sha256').update(JSON.stringify(fixturePacket)).digest('hex');
  const candidate = prepareMeasurementCandidate(fixturePacket, reviewed, packetSha, original, { allowTestFixtures: true });
  assert.equal(candidate.candidate_state, 'review_required');
  assert.equal(original, '');
});

test('the packet importer contains no network or production clients', () => {
  const source = readFileSync(new URL('../../tools/rusty-learning-ledger/import-heartbeat-packet.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /from\\s+['\"]node:(?:http|https|net|tls)['\"]/);
  assert.doesNotMatch(source, /CLOUDFLARE_API_TOKEN|MOLTBOOK_API_KEY|D1Database|wrangler/i);
});


test('requires a valid Notion page URL or immutable repository report reference', () => {
  const invalid = {
    ...fixturePacket,
    report_source: { ...fixturePacket.report_source, source_kind: 'notion_page', url_or_id: 'https://evil.example.com/page/123' }
  };
  assert.throws(() => validateHeartbeatPacket(invalid, { allowTestFixtures: true }), /exact Notion page URL/);
  const valid = {
    ...fixturePacket,
    report_source: {
      ...fixturePacket.report_source,
      source_kind: 'notion_page',
      url_or_id: 'https://app.notion.com/p/43581affb0fd812abeb8ec0d543bf97b'
    }
  };
  assert.equal(validateHeartbeatPacket(valid, { allowTestFixtures: true }), true);
  const traversal = {
    ...fixturePacket,
    report_source: { ...fixturePacket.report_source, url_or_id: '../reports/heartbeat.md@' + 'a'.repeat(40) }
  };
  assert.throws(() => validateHeartbeatPacket(traversal, { allowTestFixtures: true }), /root-relative Markdown path/);
});

test('requires report retrieval to occur after heartbeat finish and before review', () => {
  const report_source = { ...fixturePacket.report_source, retrieved_at: '2026-12-26T02:00:30Z' };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, report_source }, { allowTestFixtures: true }), /no earlier than heartbeat finish/);
});

test('requires exact Cron CPU evidence to use the scheduled_cron_cpu source kind', () => {
  const evidence_refs = fixturePacket.evidence_refs.map(item => item.ref === 'fixture:cron-cpu'
    ? { ...item, source_kind: 'workflow_run' }
    : item);
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, evidence_refs }, { allowTestFixtures: true }), /scheduled_cron_cpu evidence reference/);
});

test('requires evidence capture timestamps to be no later than the heartbeat review', () => {
  const evidence_refs = fixturePacket.evidence_refs.map((item, index) => index === 0
    ? { ...item, captured_at: '2026-12-26T02:03:00Z' }
    : item);
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, evidence_refs }, { allowTestFixtures: true }), /cannot be later than the heartbeat review/);
});

test('validates Workflow step count, errors and per-step CPU independently', () => {
  const runtime = {
    ...fixturePacket.runtime,
    workflow_step_count: 1,
    workflow_steps_unavailable_reason: null,
    workflow_steps: [{
      step_name: 'Discovery',
      outcome: 'success',
      wall_time_ms: 125,
      cpu_time_us: null,
      cpu_unavailable_reason: 'Per-step CPU is not exposed by the source.',
      source_ref: null
    }]
  };
  assert.equal(validateHeartbeatPacket({ ...fixturePacket, runtime }, { allowTestFixtures: true }), true);

  const exactCpuRuntime = {
    ...runtime,
    workflow_steps: [{
      step_name: 'Discovery',
      outcome: 'success',
      wall_time_ms: 125,
      cpu_time_us: 850,
      cpu_unavailable_reason: null,
      source_ref: 'fixture:workflow-usage'
    }]
  };
  assert.equal(validateHeartbeatPacket({ ...fixturePacket, runtime: exactCpuRuntime }, { allowTestFixtures: true }), true);

  const missingReason = {
    ...runtime,
    workflow_steps: [{ ...runtime.workflow_steps[0], cpu_unavailable_reason: null }]
  };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, runtime: missingReason }, { allowTestFixtures: true }), /cpu_unavailable_reason/);

  const wrongCount = { ...runtime, workflow_step_count: 2 };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, runtime: wrongCount }, { allowTestFixtures: true }), /matching step count/);

  const wrongErrors = { ...runtime, workflow_step_errors: 1 };
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, runtime: wrongErrors }, { allowTestFixtures: true }), /equal the number of failure outcomes/);
});

test('rejects non-integer traffic percentages and inconsistent rolling counts', () => {
  assert.throws(() => validateHeartbeatPacket({
    ...fixturePacket,
    runtime: { ...fixturePacket.runtime, traffic_percent: 99.5 }
  }, { allowTestFixtures: true }), /runtime.traffic_percent must be a non-negative safe integer/);
  const departments = fixturePacket.departments.map(item => ({ ...item }));
  departments[0].rolling_30d_eligible_checks = 0;
  departments[0].rolling_30d_completed_checks = 0;
  assert.throws(() => validateHeartbeatPacket({ ...fixturePacket, departments }, { allowTestFixtures: true }), /cannot be lower than this heartbeat counts/);
});
