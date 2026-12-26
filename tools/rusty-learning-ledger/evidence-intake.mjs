#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const SOURCE_RULES = [
  { kind: 'heartbeat_report', pattern: /^HEARTBEAT-REPORT-\d{4}-\d{2}-\d{2}-\d{4}\.md$/ },
  { kind: 'reporting_standard', path: 'HEARTBEAT-REPORTING-STANDARD.md' },
  { kind: 'engineering_event', path: 'ENGINEERING-EVENT-LEDGER.md' }
];
const CLAIM_TYPES = new Set([
  'department_completion', 'public_action', 'cpu_measurement',
  'resource_usage', 'workflow_outcome', 'notification_outcome',
  'writing_outcome', 'safety_decision'
]);
const OUTCOME_STATES = new Set([
  'PASS', 'PARTIAL', 'FAIL', 'NOT DUE', 'N/A', 'NOT AVAILABLE',
  'NOT VERIFIED', 'PENDING', 'SAFE HOLD'
]);
const POLICY_WINDOWS = new Set([
  'pre_policy_historical', 'current_100_percent', 'not_applicable'
]);
const MEASUREMENT_POLICY_VERSION = 'department-completion-v1';
const MEASUREMENT_POLICY_EFFECTIVE_AT = '2026-12-26T02:03:21.778Z';
const DEPARTMENT_IDS = new Set([
  'profile-identity', 'scheduled-trigger-cpu', 'worker-deployment',
  'workflow-execution', 'discussion-discovery', 'notification-ingestion',
  'inbox-cursor-continuity', 'notification-comment-eligibility',
  'notification-reply-queue', 'public-action-safety', 'public-verification',
  'original-post-schedule', 'new-public-discussion-comments', 'research-rss',
  'writing-quality-personality', 'account-ai-worker-reserves',
  'd1-storage-workflow-reserves'
]);
const PUBLIC_STATES = new Set([
  'green_verified_badge', 'visible_unverified', 'api_only', 'not_available'
]);
const ID_PATTERN = /^[a-z0-9][a-z0-9-]{2,63}$/;
const SHA1_PATTERN = /^[a-f0-9]{40}$/i;
const SHA256_PATTERN = /^[a-f0-9]{64}$/i;
const UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const FORBIDDEN_KEYS = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|credential|authorization|private[_-]?key|private[_-]?data|private[_-]?message|raw[_-]?(?:content|text|prompt|draft|message|post|comment)|draft[_-]?(?:text|content)|post[_-]?text|comment[_-]?text|user[_-]?(?:id|handle|name)|username|handle|email|phone|address)/i;
const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i,
  /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization)\s*[:=]\s*["']?[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:sk|rk|ghp|gho|ghu|ghs|ghr|xox[baprs])-[-A-Za-z0-9_]{12,}\b/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/
];

function fail(message) {
  throw new Error(message);
}

function assertAllowedKeys(value, allowed, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail(path + ' must be an object.');
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail('Unknown or prohibited field at ' + path + '.' + key);
  }
}

function assertSafeTree(value, path = 'manifest') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertSafeTree(item, path + '[' + index + ']'));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.test(key)) fail('Prohibited sensitive/raw field at ' + path + '.' + key);
      assertSafeTree(child, path + '.' + key);
    }
    return;
  }
  if (typeof value === 'string') {
    if (value.length > 1000) fail('Candidate text exceeds the 1000-character safety limit at ' + path);
    if (SECRET_PATTERNS.some(pattern => pattern.test(value))) {
      fail('Secret-like value detected at ' + path);
    }
    if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(value)) {
      fail('Email-like personal data detected at ' + path);
    }
  }
}

function validUtc(value) {
  if (typeof value !== 'string' || !UTC_PATTERN.test(value)) return false;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return false;
  const canonical = parsed.toISOString();
  return canonical === value || canonical.replace('.000Z', 'Z') === value;
}

function git(repoRoot, args) {
  try {
    return execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 5 * 1024 * 1024
    });
  } catch {
    fail('Local Git evidence lookup failed: git ' + args.join(' '));
  }
}

function sourceRule(path) {
  if (typeof path !== 'string' || path.includes('/') || path.includes('\\') || path.includes('..')) {
    fail('source.path must be an allowlisted root-level repository file.');
  }
  const rule = SOURCE_RULES.find(item => item.path === path || item.pattern?.test(path));
  if (!rule) fail('Source path is not allowlisted: ' + path);
  return rule;
}

function validateCountPair(denominator, numerator, percent, label, state) {
  const count = value => value === null || (Number.isInteger(value) && value >= 0);
  if (!count(denominator) || !count(numerator)) fail(label + ' counts must be non-negative integers or null.');
  if (denominator === null || numerator === null) {
    if (percent !== null) fail(label + ' percentage must be null when a count is unavailable.');
    if (!['NOT AVAILABLE', 'PENDING'].includes(state)) {
      fail(label + ' must be NOT AVAILABLE/PENDING when a count is missing.');
    }
    return;
  }
  if (numerator > denominator) fail(label + ' completed count cannot exceed eligible count.');
  if (denominator === 0) {
    if (numerator !== 0 || percent !== null || !['NOT DUE', 'N/A'].includes(state)) {
      fail(label + ' with zero eligible checks must be NOT DUE/N/A with a null percentage.');
    }
    return;
  }
  const expected = Math.round((numerator / denominator) * 10000) / 100;
  if (typeof percent !== 'number' || Math.abs(percent - expected) > 0.000001) {
    fail(label + ' percentage does not match its evidenced numerator and denominator.');
  }
  const expectedState = numerator === denominator ? 'PASS' : numerator === 0 ? 'FAIL' : 'PARTIAL';
  if (state !== expectedState) fail(label + ' outcome state does not match its evidenced counts.');
}

function validateObservation(observation, sourceText, index, reviewedAt, importedAt) {
  const allowed = [
    'observation_id', 'claim_type', 'observed_at', 'heartbeat_id', 'profile',
    'worker_version', 'department', 'policy_window', 'eligible_checks',
    'completed_checks', 'completion_percent', 'rolling_30d_checks',
    'rolling_30d_completed', 'rolling_30d_percent', 'rolling_30d_window_start', 'outcome_state',
    'source_anchor', 'line_start', 'line_end', 'evidence_refs',
    'public_verification', 'cpu_measurement', 'interpretation', 'candidate_lesson'
  ];
  assertAllowedKeys(observation, allowed, 'observations[' + index + ']');
  for (const key of allowed) {
    if (!Object.hasOwn(observation, key)) fail('Missing observation field: ' + key);
  }
  if (typeof observation.observation_id !== 'string' || !ID_PATTERN.test(observation.observation_id)) {
    fail('observation_id must be a stable lowercase slug.');
  }
  if (!CLAIM_TYPES.has(observation.claim_type)) fail('Unsupported claim_type: ' + observation.claim_type);
  if (!validUtc(observation.observed_at)) fail('observed_at must be a valid UTC timestamp.');
  if (Date.parse(observation.observed_at) > Date.parse(reviewedAt) || Date.parse(observation.observed_at) > Date.parse(importedAt)) {
    fail('observed_at cannot be later than review/import timestamps.');
  }
  if (!OUTCOME_STATES.has(observation.outcome_state)) fail('Unsupported outcome_state.');
  if (!POLICY_WINDOWS.has(observation.policy_window)) fail('Unsupported policy_window.');
  if (![null, 'A', 'B', 'NOT AVAILABLE'].includes(observation.profile)) fail('profile must be A, B, NOT AVAILABLE or null.');
  for (const [field, value] of [['heartbeat_id', observation.heartbeat_id], ['worker_version', observation.worker_version]]) {
    if (value !== null && (typeof value !== 'string' || !value.trim() || !sourceText.includes(value))) {
      fail(field + ' must be null or an exact value present in the pinned source.');
    }
  }
  if (observation.department !== null &&
      (typeof observation.department !== 'string' || !DEPARTMENT_IDS.has(observation.department))) {
    fail('department must be null or one of the 17 approved department IDs.');
  }
  if (typeof observation.source_anchor !== 'string' || !observation.source_anchor.startsWith('#')) {
    fail('source_anchor must be an exact Markdown heading.');
  }
  if (!Number.isInteger(observation.line_start) || !Number.isInteger(observation.line_end) ||
      observation.line_start < 1 || observation.line_end < observation.line_start) {
    fail('line_start/line_end must be valid one-based source line numbers.');
  }
  const lines = sourceText.split('\n');
  if (observation.line_end > lines.length) fail('Source line range exceeds the pinned report.');
  const range = lines.slice(observation.line_start - 1, observation.line_end);
  const rangeText = range.join('\n');
  if (!range.some(line => line.trim() === observation.source_anchor)) {
    fail('source_anchor is not present inside the supplied source line range.');
  }
  if (!Array.isArray(observation.evidence_refs) || observation.evidence_refs.length < 1 ||
      observation.evidence_refs.length > 20) {
    fail('evidence_refs must contain 1–20 exact source references.');
  }
  for (const ref of observation.evidence_refs) {
    if (typeof ref !== 'string' || !ref.trim() || ref.length > 160 || !rangeText.includes(ref)) {
      fail('Every evidence_ref must be a concise exact reference inside the cited pinned source line range.');
    }
  }
  if (!sourceText.includes(observation.observed_at)) {
    fail('observed_at must be present in the pinned source evidence.');
  }
  for (const field of ['interpretation', 'candidate_lesson']) {
    if (observation[field] !== null &&
        (typeof observation[field] !== 'string' || !observation[field].trim())) {
      fail(field + ' must be a concise string or null.');
    }
  }

  const metricFields = [
    'eligible_checks', 'completed_checks', 'completion_percent',
    'rolling_30d_checks', 'rolling_30d_completed', 'rolling_30d_percent', 'rolling_30d_window_start'
  ];
  if (observation.claim_type === 'department_completion') {
    if (typeof observation.department !== 'string') fail('department_completion requires an approved department slug.');
    if (!['pre_policy_historical', 'current_100_percent'].includes(observation.policy_window)) {
      fail('department_completion must declare its historical/current measurement policy window.');
    }
    if (observation.policy_window === 'pre_policy_historical') {
      if (Date.parse(observation.observed_at) > Date.parse(MEASUREMENT_POLICY_EFFECTIVE_AT)) {
        fail('Post-policy observations cannot be labelled pre-policy historical.');
      }
      if (metricFields.some(field => observation[field] !== null)) {
        fail('Pre-policy historical observations cannot backfill the new 100% completion metrics.');
      }
    } else {
      if (Date.parse(observation.observed_at) <= Date.parse(MEASUREMENT_POLICY_EFFECTIVE_AT)) {
        fail('Pre-policy observations cannot be labelled current_100_percent or backfill the new measurement window.');
      }
      validateCountPair(
        observation.eligible_checks, observation.completed_checks,
        observation.completion_percent, 'This-heartbeat completion', observation.outcome_state
      );
      const rollingState = observation.rolling_30d_checks === null || observation.rolling_30d_completed === null
        ? 'NOT AVAILABLE'
        : observation.rolling_30d_checks === 0 ? 'NOT DUE'
        : observation.rolling_30d_completed === 0 ? 'FAIL'
        : observation.rolling_30d_completed === observation.rolling_30d_checks ? 'PASS'
        : 'PARTIAL';
      validateCountPair(
        observation.rolling_30d_checks, observation.rolling_30d_completed,
        observation.rolling_30d_percent, 'Rolling 30-day reliability', rollingState
      );
      const hasRollingCounts = observation.rolling_30d_checks !== null && observation.rolling_30d_completed !== null;
      if (!hasRollingCounts) {
        if (observation.rolling_30d_window_start !== null) fail('Rolling window start must be null when rolling counts are unavailable.');
      } else {
        if (!validUtc(observation.rolling_30d_window_start)) fail('Rolling 30-day window start must be an exact UTC timestamp.');
        const expectedStart = Math.max(
          Date.parse(MEASUREMENT_POLICY_EFFECTIVE_AT),
          Date.parse(observation.observed_at) - 30 * 24 * 60 * 60 * 1000
        );
        if (Date.parse(observation.rolling_30d_window_start) !== expectedStart ||
            !sourceText.includes(observation.rolling_30d_window_start)) {
          fail('Rolling 30-day window must start at max(policy effective time, observed_at minus 30 days), evidenced in the pinned source.');
        }
      }
    }
  } else {
    if (observation.policy_window !== 'not_applicable' ||
        metricFields.some(field => observation[field] !== null)) {
      fail('Only department_completion observations may carry completion metrics.');
    }
  }

  if (observation.claim_type === 'public_action') {
    if (!PUBLIC_STATES.has(observation.public_verification)) {
      fail('public_action must declare its verification evidence state.');
    }
    const hasPublicUrl = observation.evidence_refs.some(ref => /^https?:\/\/(?:www\.)?moltbook\.com\//i.test(ref));
    if (observation.public_verification === 'green_verified_badge') {
      if (observation.outcome_state !== 'PASS' || !hasPublicUrl ||
          !/green\s+Verified|Verified badge/i.test(rangeText)) {
        fail('Public PASS requires an exact public URL and rendered green Verified badge evidence.');
      }
    } else if (observation.public_verification === 'visible_unverified' ||
               observation.public_verification === 'api_only') {
      if (!['NOT VERIFIED', 'PENDING'].includes(observation.outcome_state)) {
        fail('Visible-unverified or API-only evidence cannot be a public PASS.');
      }
    } else if (!['NOT AVAILABLE', 'PENDING'].includes(observation.outcome_state)) {
      fail('Missing public verification must remain NOT AVAILABLE/PENDING.');
    }
  } else if (observation.public_verification !== null) {
    fail('public_verification is only valid for public_action observations.');
  }

  if (observation.claim_type === 'cpu_measurement') {
    const cpu = observation.cpu_measurement;
    if (!cpu || typeof cpu !== 'object' || Array.isArray(cpu)) fail('cpu_measurement is required for CPU claims.');
    assertAllowedKeys(cpu, ['source', 'value', 'unit', 'precision'], 'cpu_measurement');
    if (!Number.isInteger(cpu.value) || cpu.value < 0) fail('CPU value must be a non-negative integer.');
    if (cpu.source === 'workersInvocationsScheduled.cpuTimeUs') {
      if (cpu.unit !== 'microseconds' || cpu.precision !== 'exact') {
        fail('Scheduled Cron CPU must retain exact microseconds and exact precision.');
      }
    } else if (cpu.source === 'observability_rounded_ms') {
      if (cpu.unit !== 'milliseconds' || cpu.precision !== 'rounded') {
        fail('Rounded Observability CPU must remain milliseconds with rounded precision; do not convert it to exact microseconds.');
      }
    } else {
      fail('Unknown CPU evidence source.');
    }
    if (!rangeText.includes(String(cpu.value))) fail('CPU value is not present in the cited source line range.');
  } else if (observation.cpu_measurement !== null) {
    fail('cpu_measurement is only valid for cpu_measurement claims.');
  }

  return true;
}

export function buildEvidenceCandidates(manifest, options = {}) {
  const repoRoot = resolve(options.repoRoot || process.cwd());
  assertSafeTree(manifest);
  assertAllowedKeys(manifest, [
    'schema_version', 'measurement_policy_version', 'import_id', 'review_status', 'reviewed_by',
    'reviewed_at', 'imported_at', 'redaction_checked', 'source', 'observations'
  ], 'manifest');
  if (manifest.schema_version !== '1.0') fail('schema_version must be 1.0.');
  if (manifest.measurement_policy_version !== MEASUREMENT_POLICY_VERSION) {
    fail('measurement_policy_version must match the pinned owner-approved department-completion policy.');
  }
  if (typeof manifest.import_id !== 'string' || !ID_PATTERN.test(manifest.import_id)) {
    fail('import_id must be a stable lowercase slug.');
  }
  if (manifest.review_status !== 'owner_reviewed' || manifest.reviewed_by !== 'owner') {
    fail('Only explicitly owner-reviewed manifests may produce candidates.');
  }
  if (!validUtc(manifest.reviewed_at) || !validUtc(manifest.imported_at) ||
      Date.parse(manifest.reviewed_at) > Date.parse(manifest.imported_at)) {
    fail('reviewed_at/imported_at must be valid UTC timestamps in chronological order.');
  }
  if (manifest.redaction_checked !== true) fail('redaction_checked must be explicitly true.');
  assertAllowedKeys(manifest.source, ['kind', 'path', 'commit', 'sha256'], 'source');
  const rule = sourceRule(manifest.source.path);
  if (manifest.source.kind !== rule.kind) fail('source.kind does not match the allowlisted source path.');
  if (!SHA1_PATTERN.test(manifest.source.commit || '') ||
      !SHA256_PATTERN.test(manifest.source.sha256 || '')) {
    fail('source.commit/source.sha256 must be exact SHA-1/SHA-256 values.');
  }
  if (!Array.isArray(manifest.observations) || manifest.observations.length < 1 ||
      manifest.observations.length > 50) {
    fail('observations must contain 1–50 candidate observations.');
  }

  const headCommit = git(repoRoot, ['rev-parse', 'HEAD']).trim();
  try {
    git(repoRoot, ['merge-base', '--is-ancestor', manifest.source.commit, headCommit]);
  } catch {
    fail('source.commit must be an ancestor of the checked-out repository commit.');
  }
  const sourceText = git(repoRoot, ['show', manifest.source.commit + ':' + manifest.source.path]);
  const actualSha = createHash('sha256').update(sourceText, 'utf8').digest('hex');
  if (actualSha !== manifest.source.sha256.toLowerCase()) {
    fail('Pinned source SHA-256 mismatch; refusing to create candidates.');
  }

  if (rule.kind === 'heartbeat_report') {
    const departmentObservations = manifest.observations.filter(item => item?.claim_type === 'department_completion');
    const observedDepartments = departmentObservations.map(item => item.department);
    if (departmentObservations.length !== DEPARTMENT_IDS.size ||
        new Set(observedDepartments).size !== DEPARTMENT_IDS.size ||
        [...DEPARTMENT_IDS].some(id => !observedDepartments.includes(id))) {
      fail('A heartbeat report must include each of the 17 departments exactly once.');
    }
    const heartbeatIds = new Set(manifest.observations.map(item => item?.heartbeat_id));
    const profiles = new Set(manifest.observations.map(item => item?.profile));
    if (heartbeatIds.size !== 1 || heartbeatIds.has(null) || profiles.size !== 1 || !['A', 'B'].includes([...profiles][0])) {
      fail('All heartbeat report observations must identify the same exact heartbeat ID and profile.');
    }
    if (!sourceText.includes('Profile ' + [...profiles][0])) {
      fail('The heartbeat report must evidence the exact Profile A/Profile B identity.');
    }
  }

  const seen = new Set();
  const candidates = manifest.observations.map((observation, index) => {
    validateObservation(observation, sourceText, index, manifest.reviewed_at, manifest.imported_at);
    if (seen.has(observation.observation_id)) fail('Duplicate observation_id: ' + observation.observation_id);
    seen.add(observation.observation_id);
    const candidateId = createHash('sha256')
      .update([
        manifest.source.commit,
        manifest.source.path,
        observation.source_anchor,
        observation.observation_id
      ].join('\n'))
      .digest('hex')
      .slice(0, 32);
    return {
      candidate_id: candidateId,
      import_id: manifest.import_id,
      measurement_policy_version: manifest.measurement_policy_version,
      claim_type: observation.claim_type,
      source_ref: {
        kind: manifest.source.kind,
        path: manifest.source.path,
        commit: manifest.source.commit,
        sha256: manifest.source.sha256,
        anchor: observation.source_anchor,
        line_start: observation.line_start,
        line_end: observation.line_end
      },
      observed_at: observation.observed_at,
      recorded_at: manifest.imported_at,
      heartbeat_id: observation.heartbeat_id,
      profile: observation.profile,
      worker_version: observation.worker_version,
      department: observation.department,
      policy_window: observation.policy_window,
      eligible_checks: observation.eligible_checks,
      completed_checks: observation.completed_checks,
      completion_percent: observation.completion_percent,
      rolling_30d_checks: observation.rolling_30d_checks,
      rolling_30d_completed: observation.rolling_30d_completed,
      rolling_30d_percent: observation.rolling_30d_percent,
      rolling_30d_window_start: observation.rolling_30d_window_start,
      outcome_state: observation.outcome_state,
      public_verification: observation.public_verification,
      cpu_measurement: observation.cpu_measurement,
      evidence_refs: observation.evidence_refs,
      interpretation: observation.interpretation,
      candidate_lesson: observation.candidate_lesson,
      review: {
        status: manifest.review_status,
        reviewed_by: manifest.reviewed_by,
        reviewed_at: manifest.reviewed_at,
        redaction_checked: manifest.redaction_checked
      }
    };
  });
  return { import_id: manifest.import_id, measurement_policy_version: manifest.measurement_policy_version, source_commit: manifest.source.commit, candidates };
}

function usage() {
  process.stderr.write('Usage: node tools/rusty-learning-ledger/evidence-intake.mjs validate <manifest.json>\n');
}

async function main(argv) {
  const [command, manifestPath] = argv;
  if (command !== 'validate' || !manifestPath) {
    usage();
    process.exitCode = 2;
    return;
  }
  const manifest = JSON.parse(readFileSync(resolve(manifestPath), 'utf8'));
  const result = buildEvidenceCandidates(manifest, { repoRoot: process.cwd() });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main(process.argv.slice(2));
}
