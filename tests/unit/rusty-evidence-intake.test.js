import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildEvidenceCandidates } from '../../tools/rusty-learning-ledger/evidence-intake.mjs';

const REPORT = "# FIXTURE ONLY — NOT OPERATIONAL EVIDENCE\n## 2026-12-26 — 02:15 UTC — Profile A\nHeartbeat ID: fixture-heartbeat-20261226-0215\nWorker: fixture-v1\nObserved: 2026-12-26T02:15:47Z\n### 2. Public activity\nPublic comment: https://www.moltbook.com/post/fixture-not-a-real-item\nRendered green Verified badge confirmed for this exact fixture item.\n### 8. Department scoreboard\nRolling 30-day window start: 2026-12-26T02:03:21.778Z\nprofile-identity: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nscheduled-trigger-cpu: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nworker-deployment: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nworkflow-execution: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\ndiscussion-discovery: eligible 0, completed 0, status NOT DUE.\nnotification-ingestion: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\ninbox-cursor-continuity: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nnotification-comment-eligibility: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nnotification-reply-queue: eligible unavailable, completed unavailable, status NOT AVAILABLE.\npublic-action-safety: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\npublic-verification: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\noriginal-post-schedule: eligible 0, completed 0, status N/A.\nnew-public-discussion-comments: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nresearch-rss: eligible 1, completed 0, completion 0.00%, rolling eligible 1, completed 0, reliability 0.00%, status FAIL.\nwriting-quality-personality: eligible 3, completed 2, completion 66.67%, rolling eligible 3, completed 2, reliability 66.67%, status PARTIAL.\naccount-ai-worker-reserves: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\nd1-storage-workflow-reserves: eligible 1, completed 1, completion 100.00%, rolling eligible 1, completed 1, reliability 100.00%, status PASS.\n### 10. CPU evidence\nworkersInvocationsScheduled.cpuTimeUs=4600\nObservability rounded CPU=4 ms\nNarrative paragraph never copied into a candidate.";
const FIXTURE_LEDGER = '{"fixture":"must remain unchanged"}' + String.fromCharCode(10);

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

const DEPARTMENT_FIXTURES = [
  ['profile-identity', 1, 1, 1, 1, 'PASS'],
  ['scheduled-trigger-cpu', 1, 1, 1, 1, 'PASS'],
  ['worker-deployment', 1, 1, 1, 1, 'PASS'],
  ['workflow-execution', 1, 1, 1, 1, 'PASS'],
  ['discussion-discovery', 0, 0, 0, 0, 'NOT DUE'],
  ['notification-ingestion', 1, 1, 1, 1, 'PASS'],
  ['inbox-cursor-continuity', 1, 1, 1, 1, 'PASS'],
  ['notification-comment-eligibility', 1, 1, 1, 1, 'PASS'],
  ['notification-reply-queue', null, null, null, null, 'NOT AVAILABLE'],
  ['public-action-safety', 1, 1, 1, 1, 'PASS'],
  ['public-verification', 1, 1, 1, 1, 'PASS'],
  ['original-post-schedule', 0, 0, 0, 0, 'N/A'],
  ['new-public-discussion-comments', 1, 1, 1, 1, 'PASS'],
  ['research-rss', 1, 0, 1, 0, 'FAIL'],
  ['writing-quality-personality', 3, 2, 3, 2, 'PARTIAL'],
  ['account-ai-worker-reserves', 1, 1, 1, 1, 'PASS'],
  ['d1-storage-workflow-reserves', 1, 1, 1, 1, 'PASS']
];

function fixture() {
  const repoRoot = mkdtempSync(join(tmpdir(), 'rusty-evidence-intake-'));
  const reportPath = 'HEARTBEAT-REPORT-2026-12-26-0215.md';
  writeFileSync(join(repoRoot, reportPath), REPORT, 'utf8');
  writeFileSync(join(repoRoot, 'learning-ledger.jsonl'), FIXTURE_LEDGER, 'utf8');
  git(repoRoot, ['init', '--initial-branch=main']);
  git(repoRoot, ['config', 'user.name', 'Rusty Fixture']);
  git(repoRoot, ['config', 'user.email', 'fixture@example.invalid']);
  git(repoRoot, ['add', reportPath, 'learning-ledger.jsonl']);
  git(repoRoot, ['commit', '-m', 'fixture source report']);
  const commit = git(repoRoot, ['rev-parse', 'HEAD']);
  const sourceText = readFileSync(join(repoRoot, reportPath), 'utf8');
  const sha256 = createHash('sha256').update(sourceText, 'utf8').digest('hex');
  const lines = REPORT.split('\n');
  const lineNumber = heading => lines.findIndex(line => line === heading) + 1;
  const scoreboardStart = lineNumber('### 8. Department scoreboard');
  const cpuStart = lineNumber('### 10. CPU evidence');
  const common = {
    heartbeat_id: 'fixture-heartbeat-20261226-0215',
    profile: 'A',
    worker_version: 'fixture-v1',
    department: null,
    observed_at: '2026-12-26T02:15:47Z',
    policy_window: 'not_applicable',
    eligible_checks: null,
    completed_checks: null,
    completion_percent: null,
    rolling_30d_checks: null,
    rolling_30d_completed: null,
    rolling_30d_percent: null,
    rolling_30d_window_start: null,
    outcome_state: 'PASS',
    source_anchor: '## 2026-12-26 — 02:15 UTC — Profile A',
    line_start: 2,
    line_end: 5,
    evidence_refs: ['fixture-heartbeat-20261226-0215'],
    public_verification: null,
    cpu_measurement: null,
    interpretation: null,
    candidate_lesson: null
  };
  const publicObservation = {
    ...common,
    observation_id: 'public-verified',
    claim_type: 'public_action',
    source_anchor: '### 2. Public activity',
    line_start: lineNumber('### 2. Public activity'),
    line_end: lineNumber('### 8. Department scoreboard') - 1,
    evidence_refs: [
      'https://www.moltbook.com/post/fixture-not-a-real-item'
    ],
    outcome_state: 'PASS',
    public_verification: 'green_verified_badge'
  };
  const departments = DEPARTMENT_FIXTURES.map(([department, eligible, completed, rollingEligible, rollingCompleted, state]) => {
    const percent = eligible > 0 ? Number((completed / eligible * 100).toFixed(2)) : null;
    const rollingPercent = rollingEligible > 0 ? Number((rollingCompleted / rollingEligible * 100).toFixed(2)) : null;
    return {
      ...common,
      observation_id: 'department-' + department,
      claim_type: 'department_completion',
      department,
      policy_window: 'current_100_percent',
      eligible_checks: eligible,
      completed_checks: completed,
      completion_percent: percent,
      rolling_30d_checks: rollingEligible,
      rolling_30d_completed: rollingCompleted,
      rolling_30d_percent: rollingPercent,
      rolling_30d_window_start: rollingEligible === null ? null : '2026-12-26T02:03:21.778Z',
      outcome_state: state,
      source_anchor: '### 8. Department scoreboard',
      line_start: scoreboardStart,
      line_end: cpuStart - 1,
      evidence_refs: [department]
    };
  });
  const cpuObservation = {
    ...common,
    observation_id: 'cpu-exact',
    claim_type: 'cpu_measurement',
    source_anchor: '### 10. CPU evidence',
    line_start: cpuStart,
    line_end: cpuStart + 2,
    evidence_refs: ['workersInvocationsScheduled.cpuTimeUs'],
    cpu_measurement: {
      source: 'workersInvocationsScheduled.cpuTimeUs',
      value: 4600,
      unit: 'microseconds',
      precision: 'exact'
    }
  };
  const manifest = {
    schema_version: '1.0',
    measurement_policy_version: 'department-completion-v1',
    import_id: 'fixture-import-20261226',
    review_status: 'owner_reviewed',
    reviewed_by: 'owner',
    reviewed_at: '2026-12-26T02:18:30Z',
    imported_at: '2026-12-26T02:18:45Z',
    redaction_checked: true,
    source: {
      kind: 'heartbeat_report',
      path: reportPath,
      commit,
      sha256
    },
    observations: [publicObservation, ...departments, cpuObservation]
  };
  return {
    repoRoot,
    manifest,
    cleanup: () => rmSync(repoRoot, { recursive: true, force: true }),
    ledgerPath: join(repoRoot, 'learning-ledger.jsonl')
  };
}

test('emits deterministic review candidates from a pinned owner-reviewed report', () => {
  const temp = fixture();
  try {
    const before = readFileSync(temp.ledgerPath, 'utf8');
    const first = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    const second = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    assert.deepEqual(first, second);
    assert.equal(first.candidates.length, 19);
    assert.equal(first.candidates.filter(item => item.claim_type === 'department_completion').length, 17);
    assert.match(first.candidates[0].candidate_id, /^[a-f0-9]{32}$/);
    assert.equal(first.candidates[0].public_verification, 'green_verified_badge');
    const writing = first.candidates.find(item => item.department === 'writing-quality-personality');
    const cpu = first.candidates.find(item => item.claim_type === 'cpu_measurement');
    assert.equal(writing.completion_percent, 66.67);
    assert.equal(writing.rolling_30d_percent, 66.67);
    assert.equal(cpu.cpu_measurement.precision, 'exact');
    assert.equal(readFileSync(temp.ledgerPath, 'utf8'), before, 'intake must never append to the learning ledger');
  } finally {
    temp.cleanup();
  }
});

test('rejects a source SHA mismatch', () => {
  const temp = fixture();
  try {
    temp.manifest.source.sha256 = '0'.repeat(64);
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /SHA-256 mismatch/);
  } finally { temp.cleanup(); }
});

test('rejects a source commit that is not in the checked-out history', () => {
  const temp = fixture();
  try {
    temp.manifest.source.commit = 'f'.repeat(40);
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Local Git evidence lookup failed|ancestor/);
  } finally { temp.cleanup(); }
});

test('rejects unallowlisted paths and path traversal', () => {
  const temp = fixture();
  try {
    temp.manifest.source.path = '../private.md';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /allowlisted root-level/);
  } finally { temp.cleanup(); }
});

test('requires explicit owner review and redaction confirmation', () => {
  const temp = fixture();
  try {
    temp.manifest.review_status = 'draft';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /owner-reviewed/);
    temp.manifest.review_status = 'owner_reviewed';
    temp.manifest.redaction_checked = false;
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /redaction_checked/);
  } finally { temp.cleanup(); }
});

test('rejects an anchor outside the pinned source line range', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].line_start = 1;
    temp.manifest.observations[0].line_end = 2;
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /source_anchor is not present/);
  } finally { temp.cleanup(); }
});

test('rejects evidence references not present in the pinned source', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].evidence_refs = ['invented public proof'];
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /inside the cited pinned source line range/);
  } finally { temp.cleanup(); }
});

test('rejects API-only public acceptance being labelled PASS', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].public_verification = 'api_only';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /cannot be a public PASS/);
  } finally { temp.cleanup(); }
});

test('rejects visible-unverified public items being labelled PASS', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].public_verification = 'visible_unverified';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /cannot be a public PASS/);
  } finally { temp.cleanup(); }
});

test('preserves rounded CPU milliseconds without converting them to exact microseconds', () => {
  const temp = fixture();
  try {
    const cpu = temp.manifest.observations.find(item => item.claim_type === 'cpu_measurement');
    cpu.cpu_measurement = { source: 'observability_rounded_ms', value: 4, unit: 'milliseconds', precision: 'rounded' };
    cpu.evidence_refs = ['Observability rounded CPU'];
    const result = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    assert.deepEqual(result.candidates.find(item => item.claim_type === 'cpu_measurement').cpu_measurement, cpu.cpu_measurement);
  } finally { temp.cleanup(); }
});

test('rejects rounded CPU presented as exact microseconds', () => {
  const temp = fixture();
  try {
    const cpu = temp.manifest.observations.find(item => item.claim_type === 'cpu_measurement');
    cpu.cpu_measurement = {
      source: 'observability_rounded_ms', value: 4, unit: 'microseconds', precision: 'exact'
    };
    cpu.evidence_refs = ['Observability rounded CPU=4 ms'];
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /must remain milliseconds/);
  } finally { temp.cleanup(); }
});

test('rejects historical pre-policy metrics being backfilled', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    observation.observed_at = '2026-12-26T02:03:21.778Z';
    observation.policy_window = 'pre_policy_historical';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /cannot backfill/);
  } finally { temp.cleanup(); }
});

test('validates zero eligible work as NOT DUE rather than 100 percent', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'profile-identity');
    observation.eligible_checks = 0;
    observation.completed_checks = 0;
    observation.completion_percent = null;
    observation.rolling_30d_checks = 0;
    observation.rolling_30d_completed = 0;
    observation.rolling_30d_percent = null;
    observation.outcome_state = 'NOT DUE';
    const result = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    assert.equal(result.candidates[1].completion_percent, null);
  } finally { temp.cleanup(); }
});

test('rejects inconsistent numerator, denominator and percentage', () => {
  const temp = fixture();
  try {
    temp.manifest.observations.find(item => item.department === 'writing-quality-personality').completion_percent = 100;
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /does not match/);
  } finally { temp.cleanup(); }
});

test('rejects duplicate observation IDs', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[1].observation_id = temp.manifest.observations[0].observation_id;
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Duplicate observation_id/);
  } finally { temp.cleanup(); }
});

test('rejects sensitive fields, raw text and secret-like values', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].raw_comment_text = 'private content';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }));
    delete temp.manifest.observations[0].raw_comment_text;
    temp.manifest.observations[0].interpretation = 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Secret-like value detected/);
  } finally { temp.cleanup(); }
});

test('rejects duplicate review IDs and non-UTC timestamps', () => {
  const temp = fixture();
  try {
    temp.manifest.observations.push({ ...temp.manifest.observations[0], observation_id: 'public-verified' });
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Duplicate observation_id/);
    temp.manifest.observations[0].observed_at = '2026-12-26 01:15:47';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /valid UTC timestamp/);
  } finally { temp.cleanup(); }
});

test('rejects a missing source heading even when the file hash is correct', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].source_anchor = '### 9. Missing heading';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /source_anchor is not present/);
  } finally { temp.cleanup(); }
});

test('requires an exact public URL and green badge text for public PASS', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[0].evidence_refs = ['Rendered green Verified badge confirmed for this exact fixture item.'];
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /exact public URL and rendered green Verified badge/);
  } finally { temp.cleanup(); }
});

test('does not expose source report paragraphs in candidate output', () => {
  const temp = fixture();
  try {
    const output = JSON.stringify(buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }));
    assert.equal(output.includes('RUSTY // LIVE HEARTBEAT REPORT'), false);
    assert.equal(output.includes('Narrative paragraph never copied into a candidate.'), false);
    assert.equal(output.includes('Rendered green Verified badge confirmed'), false);
  } finally { temp.cleanup(); }
});

test('keeps SAFE HOLD separate from task completion metrics', () => {
  const temp = fixture();
  try {
    const safeHold = {
      ...temp.manifest.observations[0],
      observation_id: 'safety-hold',
      source_anchor: '## 2026-12-26 — 02:15 UTC — Profile A',
      line_start: 2,
      line_end: 5,
      claim_type: 'safety_decision',
      policy_window: 'not_applicable',
      outcome_state: 'SAFE HOLD',
      public_verification: null,
      source_anchor: '## 2026-12-26 — 02:15 UTC — Profile A',
      line_start: 2,
      line_end: 5,
      evidence_refs: ['fixture-heartbeat-20261226-0215']
    };
    temp.manifest.observations.push(safeHold);
    const result = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    assert.equal(result.candidates.at(-1).outcome_state, 'SAFE HOLD');
    assert.equal(result.candidates.at(-1).completion_percent, null);
  } finally { temp.cleanup(); }
});

test('requires unknown current-policy denominators to remain NOT AVAILABLE', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    observation.eligible_checks = null;
    observation.completed_checks = null;
    observation.completion_percent = null;
    observation.outcome_state = 'NOT AVAILABLE';
    const result = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    const writing = result.candidates.find(item => item.department === 'writing-quality-personality');
    assert.equal(writing.completion_percent, null);
    assert.equal(writing.rolling_30d_percent, 66.67);
    assert.equal(writing.outcome_state, 'NOT AVAILABLE');
  } finally { temp.cleanup(); }
});

test('rejects a pre-policy report labelled as current 100 percent measurement', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    observation.observed_at = '2026-12-26T02:03:21.778Z';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Pre-policy observations cannot be labelled current_100_percent/);
  } finally { temp.cleanup(); }
});

test('rejects a post-policy report labelled as pre-policy historical', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    observation.policy_window = 'pre_policy_historical';
    observation.eligible_checks = null;
    observation.completed_checks = null;
    observation.completion_percent = null;
    observation.rolling_30d_checks = null;
    observation.rolling_30d_completed = null;
    observation.rolling_30d_percent = null;
    observation.rolling_30d_window_start = null;
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Post-policy observations cannot be labelled pre-policy historical/);
  } finally { temp.cleanup(); }
});

test('requires all 17 departments exactly once for a heartbeat report', () => {
  const temp = fixture();
  try {
    const index = temp.manifest.observations.findIndex(item => item.department === 'writing-quality-personality');
    temp.manifest.observations.splice(index, 1);
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /each of the 17 departments exactly once/);
  } finally { temp.cleanup(); }
});

test('rejects duplicate department IDs in a heartbeat report', () => {
  const temp = fixture();
  try {
    const original = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    temp.manifest.observations.push({ ...original, observation_id: 'department-writing-duplicate' });
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /each of the 17 departments exactly once/);
  } finally { temp.cleanup(); }
});

test('requires one exact heartbeat ID and profile across the report packet', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.claim_type === 'cpu_measurement');
    observation.profile = 'B';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /same exact heartbeat ID and profile/);
  } finally { temp.cleanup(); }
});

test('rejects a manifest with an unknown measurement policy version', () => {
  const temp = fixture();
  try {
    temp.manifest.measurement_policy_version = 'legacy-policy';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /measurement_policy_version/);
  } finally { temp.cleanup(); }
});

test('rejects rolling 30-day counts without an evidenced policy-window start', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    observation.rolling_30d_window_start = null;
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Rolling 30-day window start must be an exact UTC timestamp/);
  } finally { temp.cleanup(); }
});

test('rejects rolling 30-day windows that predate the policy effective time', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations.find(item => item.department === 'writing-quality-personality');
    observation.rolling_30d_window_start = '2026-12-25T02:15:47Z';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Rolling 30-day window must start at max/);
  } finally { temp.cleanup(); }
});

test('intake implementation has no network, connector or production client calls', () => {
  const source = readFileSync(new URL('../../tools/rusty-learning-ledger/evidence-intake.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bfetch\s*\(/i);
  assert.doesNotMatch(source, /process\.env|mcp__|D1Database|WorkerEntrypoint|WorkersAI/i);
  assert.match(source, /execFileSync\('git'/);
});
