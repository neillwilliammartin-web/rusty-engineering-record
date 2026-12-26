import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildEvidenceCandidates } from '../../tools/rusty-learning-ledger/evidence-intake.mjs';

const REPORT = `# RUSTY // LIVE HEARTBEAT REPORT
## 2026-12-26 — 01:15 UTC — Profile A
Heartbeat ID: rusty-online-20261226011500000
Worker: v500
Observed: 2026-12-26T01:15:47Z
### 2. Public activity
Public comment: https://www.moltbook.com/post/fixture-public-item
Rendered green Verified badge confirmed for this exact public item.
### 8. Department scoreboard
Writing: eligible 3, completed 2, completion 66.67%.
Rolling 30 days: eligible 12, completed 10, reliability 83.33%.
### 10. CPU evidence
workersInvocationsScheduled.cpuTimeUs=4600
Observability rounded CPU=4 ms
    assert.equal(output.includes('Narrative paragraph never copied into a candidate.'), false);
    assert.equal(output.includes('Rendered green Verified badge confirmed'), false);
`;
const FIXTURE_LEDGER = '{"fixture":"must remain unchanged"}
';

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function fixture() {
  const repoRoot = mkdtempSync(join(tmpdir(), 'rusty-evidence-intake-'));
  writeFileSync(join(repoRoot, 'HEARTBEAT-REPORT-2026-12-26-0115.md'), REPORT, 'utf8');
  writeFileSync(join(repoRoot, 'learning-ledger.jsonl'), FIXTURE_LEDGER, 'utf8');
  git(repoRoot, ['init', '--initial-branch=main']);
  git(repoRoot, ['config', 'user.name', 'Rusty Fixture']);
  git(repoRoot, ['config', 'user.email', 'fixture@example.invalid']);
  git(repoRoot, ['add', 'HEARTBEAT-REPORT-2026-12-26-0115.md', 'learning-ledger.jsonl']);
  git(repoRoot, ['commit', '-m', 'fixture source report']);
  const commit = git(repoRoot, ['rev-parse', 'HEAD']);
  const sourceText = readFileSync(join(repoRoot, 'HEARTBEAT-REPORT-2026-12-26-0115.md'), 'utf8');
  const sha256 = createHash('sha256').update(sourceText, 'utf8').digest('hex');
  const common = {
    heartbeat_id: 'rusty-online-20261226011500000',
    profile: 'A',
    worker_version: 'v500',
    department: null,
    observed_at: '2026-12-26T01:15:47Z',
    policy_window: 'not_applicable',
    eligible_checks: null,
    completed_checks: null,
    completion_percent: null,
    rolling_30d_checks: null,
    rolling_30d_completed: null,
    rolling_30d_percent: null,
    outcome_state: 'PASS',
    source_anchor: '## 2026-12-26 — 01:15 UTC — Profile A',
    line_start: 2,
    line_end: 5,
    evidence_refs: ['rusty-online-20261226011500000'],
    public_verification: null,
    cpu_measurement: null,
    interpretation: null,
    candidate_lesson: null
  };
  const manifest = {
    schema_version: '1.0',
    import_id: 'fixture-import-20261226',
    review_status: 'owner_reviewed',
    reviewed_by: 'owner',
    reviewed_at: '2026-12-26T02:18:30Z',
    imported_at: '2026-12-26T02:18:45Z',
    redaction_checked: true,
    source: {
      kind: 'heartbeat_report',
      path: 'HEARTBEAT-REPORT-2026-12-26-0115.md',
      commit,
      sha256
    },
    observations: [
      { ...common, observation_id: 'public-verified', claim_type: 'public_action', source_anchor: '### 2. Public activity', line_start: 6, line_end: 8, evidence_refs: ['rusty-online-20261226011500000', 'https://www.moltbook.com/post/fixture-public-item'], outcome_state: 'PASS', public_verification: 'green_verified_badge' },
      { ...common, observation_id: 'department-writing', claim_type: 'department_completion', department: 'writing', policy_window: 'current_100_percent', source_anchor: '### 8. Department scoreboard', line_start: 9, line_end: 11, evidence_refs: ['Writing', 'Rolling 30 days'], eligible_checks: 3, completed_checks: 2, completion_percent: 66.67, rolling_30d_checks: 12, rolling_30d_completed: 10, rolling_30d_percent: 83.33, outcome_state: 'PARTIAL' },
      { ...common, observation_id: 'cpu-exact', claim_type: 'cpu_measurement', source_anchor: '### 10. CPU evidence', line_start: 12, line_end: 14, evidence_refs: ['workersInvocationsScheduled.cpuTimeUs'], cpu_measurement: { source: 'workersInvocationsScheduled.cpuTimeUs', value: 4600, unit: 'microseconds', precision: 'exact' } }
    ]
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
    assert.equal(first.candidates.length, 3);
    assert.match(first.candidates[0].candidate_id, /^[a-f0-9]{32}$/);
    assert.equal(first.candidates[0].public_verification, 'green_verified_badge');
    assert.equal(first.candidates[1].completion_percent, 66.67);
    assert.equal(first.candidates[1].rolling_30d_percent, 83.33);
    assert.equal(first.candidates[2].cpu_measurement.precision, 'exact');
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
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /exact reference present/);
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
    const cpu = temp.manifest.observations[2];
    cpu.cpu_measurement = { source: 'observability_rounded_ms', value: 4, unit: 'milliseconds', precision: 'rounded' };
    cpu.evidence_refs = ['Observability rounded CPU'];
    const result = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    assert.deepEqual(result.candidates[2].cpu_measurement, cpu.cpu_measurement);
  } finally { temp.cleanup(); }
});

test('rejects rounded CPU presented as exact microseconds', () => {
  const temp = fixture();
  try {
    temp.manifest.observations[2].cpu_measurement = {
      source: 'observability_rounded_ms', value: 4, unit: 'microseconds', precision: 'exact'
    };
    temp.manifest.observations[2].evidence_refs = ['Observability rounded CPU=4 ms'];
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /must remain milliseconds/);
  } finally { temp.cleanup(); }
});

test('rejects historical pre-policy metrics being backfilled', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations[1];
    observation.policy_window = 'pre_policy_historical';
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /cannot backfill/);
  } finally { temp.cleanup(); }
});

test('validates zero eligible work as NOT DUE rather than 100 percent', () => {
  const temp = fixture();
  try {
    const observation = temp.manifest.observations[1];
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
    temp.manifest.observations[1].completion_percent = 100;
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
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /Unknown or prohibited field|Prohibited sensitive/raw field/);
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
    temp.manifest.observations[0].evidence_refs = ['rusty-online-20261226011500000'];
    assert.throws(() => buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }), /exact public URL and rendered green Verified badge/);
  } finally { temp.cleanup(); }
});

test('does not expose source report paragraphs in candidate output', () => {
  const temp = fixture();
  try {
    const output = JSON.stringify(buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot }));
    assert.equal(output.includes('RUSTY // LIVE HEARTBEAT REPORT'), false);
    assert.equal(output.includes('Narrative paragraph never copied into a candidate.'), false);\n    assert.equal(output.includes('Rendered green Verified badge confirmed'), false);
  } finally { temp.cleanup(); }
});


test('keeps SAFE HOLD separate from task completion metrics', () => {
  const temp = fixture();
  try {
    const safeHold = {
      ...temp.manifest.observations[0],
      observation_id: 'safety-hold',
      claim_type: 'safety_decision',
      policy_window: 'not_applicable',
      outcome_state: 'SAFE HOLD',
      public_verification: null,
      evidence_refs: ['rusty-online-20261226011500000']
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
    const observation = temp.manifest.observations[1];
    observation.eligible_checks = null;
    observation.completed_checks = null;
    observation.completion_percent = null;
    observation.outcome_state = 'NOT AVAILABLE';
    const result = buildEvidenceCandidates(temp.manifest, { repoRoot: temp.repoRoot });
    assert.equal(result.candidates[1].completion_percent, null);
    assert.equal(result.candidates[1].rolling_30d_percent, 83.33);
  } finally { temp.cleanup(); }
});
