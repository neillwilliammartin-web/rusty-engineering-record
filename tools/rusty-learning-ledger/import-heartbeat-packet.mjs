#!/usr/bin/env node
import { createHash } from 'node:crypto';
import {
  existsSync, mkdirSync, readFileSync, writeFileSync
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseLearningLedger, validateLearningEvent } from './ledger.mjs';

export const DEPARTMENT_IDS = [
  'profile-identity',
  'scheduled-trigger-cpu',
  'worker-deployment',
  'workflow-execution',
  'discussion-discovery',
  'notification-ingestion',
  'inbox-cursor-continuity',
  'notification-comment-eligibility',
  'notification-reply-queue',
  'public-action-safety',
  'public-verification',
  'original-post-schedule',
  'new-public-discussion-comments',
  'research-rss',
  'writing-quality-personality',
  'account-ai-worker-reserves',
  'd1-storage-workflow-reserves'
];

const DEPARTMENT_STATUSES = new Set([
  'PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD', 'NOT_DUE',
  'NOT_AVAILABLE', 'PENDING', 'N_A'
]);
const CONFIDENCE = new Set(['high', 'medium', 'low', 'not_assessed']);
const EVIDENCE_KINDS = new Set(['heartbeat_report', 'reporting_standard', 'engineering_event', 'public_readback', 'public_verified_badge', 'scheduled_cron_cpu', 'cloudflare_reserve', 'internal_budget', 'worker_version', 'workflow_run', 'notion_page', 'repository_report', 'report_section']);
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const ID = /^[a-z0-9][a-z0-9._:-]{2,127}$/;
const SHA256 = /^[a-f0-9]{64}$/i;
const FORBIDDEN_KEYS = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|credential|authorization|private[_-]?key|private[_-]?data|private[_-]?message|raw[_-]?(?:content|text|prompt|draft|message|post|comment)|draft[_-]?(?:text|content)|post[_-]?text|comment[_-]?text|user[_-]?(?:id|handle|name)|username|handle|email|phone|address|display[_-]?name|sender|author|actor|account[_-]?id)/i;
const SECRET_VALUES = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization)\s*[:=]\s*["']?[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:sk|rk|ghp|gho|ghu|ghs|ghr|xox[baprs])-[-A-Za-z0-9_]{12,}\b/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/
];

function fail(message) {
  throw new Error(message);
}

function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(label + ' must be an object.');
  return value;
}

function exactKeys(value, required, optional, label) {
  object(value, label);
  const allowed = new Set(required.concat(optional || []));
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) fail(label + ' contains unsupported field: ' + key);
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) fail(label + ' is missing required field: ' + key);
  }
}

function textValue(value, label, max = 500) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    fail(label + ' must be a non-empty string no longer than ' + max + ' characters.');
  }
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value) ||
      /\B@[A-Za-z0-9_]{2,}/.test(value) ||
      SECRET_VALUES.some(pattern => pattern.test(value))) {
    fail(label + ' contains prohibited personal or secret-like content.');
  }
  return value;
}

function integerOrNull(value, label) {
  if (value !== null && (!Number.isSafeInteger(value) || value < 0)) {
    fail(label + ' must be a non-negative safe integer or null.');
  }
}

function numberOrNull(value, label) {
  if (value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
    fail(label + ' must be a non-negative finite number or null.');
  }
}

function validUtc(value) {
  if (typeof value !== 'string' || !UTC.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().replace('.000Z', 'Z') === value;
}

function timestampOrNull(value, label) {
  if (value !== null && !validUtc(value)) fail(label + ' must be UTC ISO-8601 seconds ending in Z, or null.');
}

function evidenceRefs(value, label, allowEmpty = false) {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
    fail(label + ' must be an array' + (allowEmpty ? '.' : ' containing at least one reference.'));
  }
  return value.map((item, index) => {
    exactKeys(item, ['source_kind', 'ref', 'captured_at'], ['sha256'], label + '[' + index + ']');
    textValue(item.source_kind, label + '[' + index + '].source_kind', 80);
    if (!EVIDENCE_KINDS.has(item.source_kind)) fail(label + '[' + index + '].source_kind is not an approved evidence kind.');
    textValue(item.ref, label + '[' + index + '].ref', 1000);
    if (!validUtc(item.captured_at)) fail(label + '[' + index + '].captured_at must be a valid UTC timestamp.');
    if (item.sha256 !== undefined && !SHA256.test(item.sha256)) {
      fail(label + '[' + index + '].sha256 must be a 64-character SHA-256 digest.');
    }
    return item;
  });
}

function validateDepartment(department, index, packet) {
  const label = 'departments[' + index + ']';
  exactKeys(
    department,
    ['department_id', 'status', 'eligible_checks', 'completed_checks',
      'rolling_30d_eligible_checks', 'rolling_30d_completed_checks', 'evidence_refs'],
    ['shortfall', 'corrective_action', 'next_proof_point', 'mandatory_failure', 'mandatory_failure_reason'],
    label
  );
  if (department.department_id !== DEPARTMENT_IDS[index]) {
    fail(label + '.department_id must be ' + DEPARTMENT_IDS[index] + ' in the canonical order.');
  }
  if (!DEPARTMENT_STATUSES.has(department.status)) fail(label + '.status is not an approved department state.');
  for (const key of ['eligible_checks', 'completed_checks', 'rolling_30d_eligible_checks', 'rolling_30d_completed_checks']) {
    integerOrNull(department[key], label + '.' + key);
  }
  const eligible = department.eligible_checks;
  const completed = department.completed_checks;
  if (eligible !== null && completed !== null && completed > eligible) {
    fail(label + '.completed_checks cannot exceed eligible_checks.');
  }
  if (department.status === 'PASS' && !(eligible > 0 && completed === eligible)) {
    fail(label + ' PASS requires a positive denominator and completed_checks equal to eligible_checks.');
  }
  if (department.status === 'PARTIAL' && !(eligible > 0 && completed > 0 && completed < eligible)) {
    fail(label + ' PARTIAL requires a positive denominator and some, but not all, checks completed.');
  }
  if (department.status === 'FAIL') {
    const mandatory = department.mandatory_failure === true &&
      typeof department.mandatory_failure_reason === 'string' &&
      department.mandatory_failure_reason.trim().length > 0;
    if (!(eligible > 0 && completed === 0) && !mandatory) {
      fail(label + ' FAIL requires zero completed eligible checks or an evidenced mandatory failure reason.');
    }
  }
  if (department.status === 'NOT_DUE' && !(eligible === 0 && completed === 0)) {
    fail(label + ' NOT_DUE requires zero eligible and zero completed checks.');
  }
  if (department.status === 'NOT_AVAILABLE' || department.status === 'PENDING') {
    if (eligible !== null && completed !== null) {
      fail(label + ' ' + department.status + ' requires at least one missing count.');
    }
  }
  if (department.status === 'N_A' && !(eligible === null && completed === null)) {
    fail(label + ' N_A requires both current counts to be null.');
  }
  if (department.status === 'SAFE_HOLD' && eligible !== null && completed !== null &&
      (eligible === 0 || completed > eligible)) {
    fail(label + ' SAFE_HOLD counts, when supplied, must describe positive safety checks.');
  }
  const rollingEligible = department.rolling_30d_eligible_checks;
  const rollingCompleted = department.rolling_30d_completed_checks;
  if (rollingEligible !== null && rollingCompleted !== null && rollingCompleted > rollingEligible) {
    fail(label + ' rolling completed checks cannot exceed rolling eligible checks.');
  }
  if (rollingEligible === 0 && rollingCompleted !== 0) {
    fail(label + ' zero rolling eligible checks requires zero rolling completed checks.');
  }
  if (packet.measurement_window_start_heartbeat_id === packet.heartbeat_id &&
      (rollingEligible !== eligible || rollingCompleted !== completed)) {
    fail(label + ' first policy-window heartbeat must not include pre-policy rolling counts.');
  }
  evidenceRefs(department.evidence_refs, label + '.evidence_refs');
  for (const key of ['shortfall', 'corrective_action', 'next_proof_point', 'mandatory_failure_reason']) {
    if (department[key] !== undefined && department[key] !== null) textValue(department[key], label + '.' + key, 300);
  }
  if (department.mandatory_failure !== undefined && typeof department.mandatory_failure !== 'boolean') {
    fail(label + '.mandatory_failure must be boolean when supplied.');
  }
}

function validateAction(action, index) {
  const label = 'public_activity.actions[' + index + ']';
  exactKeys(action, ['action_type', 'attempted', 'api_accepted', 'publicly_visible',
    'verified_badge_confirmed', 'visible_unverified', 'pending', 'failed', 'held', 'evidence_refs'], [], label);
  const expected = ['post', 'comment', 'reply'][index];
  if (action.action_type !== expected) fail(label + '.action_type must be ' + expected + '.');
  for (const key of ['attempted', 'api_accepted', 'publicly_visible', 'verified_badge_confirmed',
    'visible_unverified', 'pending', 'failed', 'held']) {
    if (!Number.isSafeInteger(action[key]) || action[key] < 0) fail(label + '.' + key + ' must be a non-negative integer.');
  }
  if (action.api_accepted > action.attempted || action.publicly_visible > action.attempted ||
      action.verified_badge_confirmed > action.publicly_visible ||
      action.visible_unverified > action.publicly_visible ||
      action.verified_badge_confirmed + action.visible_unverified > action.publicly_visible) {
    fail(label + ' has inconsistent attempted/accepted/visible/verified counts.');
  }
  const refs = evidenceRefs(action.evidence_refs, label + '.evidence_refs', true);
  if (action.publicly_visible > 0 && !refs.some(ref => ref.source_kind === 'public_readback')) {
    fail(label + ' public visibility requires a public_readback evidence reference.');
  }
  if (action.verified_badge_confirmed > 0 && !refs.some(ref => ref.source_kind === 'public_verified_badge')) {
    fail(label + ' verified actions require an individual public_verified_badge evidence reference.');
  }
}

function validateResourceDomain(domain, label, allowedMetrics, allowedEvidenceRefs) {
  exactKeys(domain, ['observed_at', 'source_ref', 'metrics'], [], label);
  timestampOrNull(domain.observed_at, label + '.observed_at');
  if (domain.source_ref !== null) textValue(domain.source_ref, label + '.source_ref', 1000);
  if (!Array.isArray(domain.metrics)) fail(label + '.metrics must be an array.');
  const seen = new Set();
  for (const [index, metric] of domain.metrics.entries()) {
    const mlabel = label + '.metrics[' + index + ']';
    exactKeys(metric, ['metric_id', 'used', 'limit', 'unit', 'state', 'unavailable_reason'], [], mlabel);
    if (!allowedMetrics.has(metric.metric_id) || seen.has(metric.metric_id)) fail(mlabel + '.metric_id is unsupported or duplicated.');
    seen.add(metric.metric_id);
    if (!['observed', 'unavailable', 'not_applicable'].includes(metric.state)) fail(mlabel + '.state is invalid.');
    numberOrNull(metric.used, mlabel + '.used');
    numberOrNull(metric.limit, mlabel + '.limit');
    textValue(metric.unit, mlabel + '.unit', 40);
    if (metric.state === 'observed') {
      if (metric.used === null || domain.observed_at === null || domain.source_ref === null || !allowedEvidenceRefs.has(domain.source_ref) || metric.unavailable_reason !== null) {
        fail(mlabel + ' observed values require used, source timestamp/reference and no unavailable reason.');
      }
    } else if (metric.used !== null || metric.limit !== null || typeof metric.unavailable_reason !== 'string' || !metric.unavailable_reason.trim()) {
      fail(mlabel + ' unavailable/not-applicable values require null numbers and an explicit reason.');
    }
  }
}

export function expectedPacketId(heartbeatId, reportRevision) {
  return 'hb-' + createHash('sha256').update(heartbeatId + '\n' + reportRevision).digest('hex').slice(0, 24);
}

export function validateHeartbeatPacket(packet, options = {}) {
  const allowTestFixtures = options.allowTestFixtures === true;
  exactKeys(packet, [
    'schema_version', 'packet_id', 'report_revision', 'heartbeat_id', 'profile',
    'scheduled_at', 'started_at', 'finished_at', 'reviewed_at',
    'timestamp_unavailable_reasons', 'report_source', 'review_state',
    'measurement_policy_version', 'measurement_policy_effective_at',
    'measurement_window_start_heartbeat_id', 'measurement_window_start_reviewed_at',
    'departments', 'public_activity', 'runtime', 'resources', 'evidence_refs', 'claims'
  ], allowTestFixtures ? ['test_fixture'] : [], 'packet');
  if (allowTestFixtures && packet.test_fixture !== true) fail('Test fixture mode requires test_fixture=true.');
  if (!allowTestFixtures && packet.test_fixture === true) fail('Test fixtures cannot be imported by the CLI.');
  if (packet.schema_version !== 'rusty-heartbeat-evidence/v1') fail('Unsupported schema_version.');
  textValue(packet.heartbeat_id, 'heartbeat_id', 128);
  if (!ID.test(packet.heartbeat_id)) fail('heartbeat_id must be a stable identifier.');
  if (allowTestFixtures) {
    if (!packet.heartbeat_id.startsWith('fixture-heartbeat-not-real-')) fail('Test fixtures must use the explicit fixture heartbeat ID prefix.');
  } else if (!/^rusty-online-\\d{17}$/.test(packet.heartbeat_id)) {
    fail('heartbeat_id must be an exact natural Rusty online heartbeat ID.');
  }
  if (!['A', 'B'].includes(packet.profile)) fail('profile must be A or B.');
  textValue(packet.report_revision, 'report_revision', 160);
  if (packet.packet_id !== expectedPacketId(packet.heartbeat_id, packet.report_revision)) {
    fail('packet_id must be the deterministic SHA-256-derived ID for heartbeat_id and report_revision.');
  }
  if (packet.review_state !== 'completed-reviewed') fail('Only completed-reviewed heartbeat packets may be prepared.');
  textValue(packet.measurement_policy_version, 'measurement_policy_version', 120);
  if (!validUtc(packet.measurement_policy_effective_at)) fail('measurement_policy_effective_at must be a valid UTC timestamp.');
  if (!ID.test(packet.measurement_window_start_heartbeat_id)) fail('measurement_window_start_heartbeat_id must be a stable identifier.');
  if (!allowTestFixtures && !/^rusty-online-\\d{17}$/.test(packet.measurement_window_start_heartbeat_id)) {
    fail('measurement_window_start_heartbeat_id must reference a natural Rusty online heartbeat.');
  }
  if (!validUtc(packet.measurement_window_start_reviewed_at)) fail('measurement_window_start_reviewed_at must be a valid UTC timestamp.');

  for (const key of ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at']) {
    timestampOrNull(packet[key], key);
  }
  if (packet.reviewed_at === null) fail('completed-reviewed packets require reviewed_at.');
  if (packet.reviewed_at < packet.measurement_policy_effective_at) {
    fail('Pre-policy heartbeat reports cannot be imported into the new measurement window.');
  }
  if (packet.measurement_window_start_reviewed_at < packet.measurement_policy_effective_at ||
      packet.measurement_window_start_reviewed_at > packet.reviewed_at) {
    fail('The rolling measurement window must start at or after policy effectiveness and no later than this review.');
  }
  const ordered = ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at']
    .map(key => packet[key]).filter(Boolean);
  for (let i = 1; i < ordered.length; i++) {
    if (ordered[i] < ordered[i - 1]) fail('Heartbeat timestamps must be chronological.');
  }
  exactKeys(packet.timestamp_unavailable_reasons, [], ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at'], 'timestamp_unavailable_reasons');
  for (const key of ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at']) {
    const reason = packet.timestamp_unavailable_reasons[key];
    if (packet[key] === null) textValue(reason, 'timestamp_unavailable_reasons.' + key, 240);
    else if (reason !== undefined && reason !== null) fail('A timestamp reason is only allowed when ' + key + ' is null.');
  }

  exactKeys(packet.report_source,
    ['source_kind', 'url_or_id', 'title', 'retrieved_at', 'revision'],
    ['export_sha256'], 'report_source');
  if (!['notion_page', 'repository_report'].includes(packet.report_source.source_kind)) {
    fail('report_source.source_kind must be notion_page or repository_report.');
  }
  textValue(packet.report_source.url_or_id, 'report_source.url_or_id', 1000);
  textValue(packet.report_source.title, 'report_source.title', 240);
  textValue(packet.report_source.revision, 'report_source.revision', 160);
  if (packet.report_source.revision !== packet.report_revision) fail('report_revision must exactly match report_source.revision.');
  if (!validUtc(packet.report_source.retrieved_at) || packet.report_source.retrieved_at > packet.reviewed_at) {
    fail('report_source.retrieved_at must be valid and no later than reviewed_at.');
  }
  if (packet.report_source.export_sha256 !== undefined && !SHA256.test(packet.report_source.export_sha256)) {
    fail('report_source.export_sha256 must be a 64-character digest when supplied.');
  }

  evidenceRefs(packet.evidence_refs, 'evidence_refs');
  if (!Array.isArray(packet.departments) || packet.departments.length !== DEPARTMENT_IDS.length) {
    fail('departments must contain exactly all 17 approved departments.');
  }
  packet.departments.forEach((department, index) => validateDepartment(department, index, packet));

  exactKeys(packet.public_activity, ['actions', 'notifications'], [], 'public_activity');
  if (!Array.isArray(packet.public_activity.actions) || packet.public_activity.actions.length !== 3) {
    fail('public_activity.actions must contain post, comment and reply entries.');
  }
  packet.public_activity.actions.forEach(validateAction);
  exactKeys(packet.public_activity.notifications, ['reply', 'follow', 'upvote_like', 'other'], [], 'public_activity.notifications');
  for (const [key, value] of Object.entries(packet.public_activity.notifications)) {
    if (!Number.isSafeInteger(value) || value < 0) fail('public_activity.notifications.' + key + ' must be a non-negative aggregate count.');
  }

  exactKeys(packet.runtime, [
    'scheduled_cron_cpu_time_us', 'scheduled_cron_cpu_source_ref', 'wall_time_ms',
    'workflow_wall_time_ms', 'workflow_step_errors', 'worker_version_id',
    'deployment_id', 'traffic_percent'
  ], [], 'runtime');
  integerOrNull(packet.runtime.scheduled_cron_cpu_time_us, 'runtime.scheduled_cron_cpu_time_us');
  if (packet.runtime.scheduled_cron_cpu_time_us !== null) {
    textValue(packet.runtime.scheduled_cron_cpu_source_ref, 'runtime.scheduled_cron_cpu_source_ref', 1000);
    if (!packet.evidence_refs.some(ref => ref.ref === packet.runtime.scheduled_cron_cpu_source_ref)) {
      fail('Exact scheduled Cron CPU requires a matching evidence reference.');
    }
  } else if (packet.runtime.scheduled_cron_cpu_source_ref !== null) {
    fail('A CPU source reference cannot be supplied when exact scheduled CPU is unavailable.');
  }
  numberOrNull(packet.runtime.wall_time_ms, 'runtime.wall_time_ms');
  numberOrNull(packet.runtime.workflow_wall_time_ms, 'runtime.workflow_wall_time_ms');
  integerOrNull(packet.runtime.workflow_step_errors, 'runtime.workflow_step_errors');
  for (const key of ['worker_version_id', 'deployment_id']) {
    if (packet.runtime[key] !== null) textValue(packet.runtime[key], 'runtime.' + key, 128);
  }
  numberOrNull(packet.runtime.traffic_percent, 'runtime.traffic_percent');
  if (packet.runtime.traffic_percent !== null && packet.runtime.traffic_percent > 100) {
    fail('runtime.traffic_percent cannot exceed 100.');
  }

  exactKeys(packet.resources, ['cloudflare_account', 'internal_budgets'], [], 'resources');
  const evidenceRefSet = new Set(packet.evidence_refs.map(ref => ref.ref));
  validateResourceDomain(packet.resources.cloudflare_account, 'resources.cloudflare_account',
    new Set(['worker_requests', 'workers_ai_neurons', 'd1_rows_read', 'd1_rows_written', 'd1_storage_bytes', 'workflow_steps']), evidenceRefSet);
  validateResourceDomain(packet.resources.internal_budgets, 'resources.internal_budgets',
    new Set(['research_budget', 'notification_reply_budget', 'shared_public_actions', 'rss_budget', 'posthog_reserved_request']), evidenceRefSet);

  if (!Array.isArray(packet.claims)) fail('claims must be an array.');
  for (const [index, claim] of packet.claims.entries()) {
    const label = 'claims[' + index + ']';
    exactKeys(claim, ['epistemic_status', 'statement', 'confidence', 'evidence_refs'], [], label);
    if (!['observed', 'inferred', 'unknown'].includes(claim.epistemic_status)) fail(label + '.epistemic_status is invalid.');
    textValue(claim.statement, label + '.statement', 300);
    if (!CONFIDENCE.has(claim.confidence)) fail(label + '.confidence is invalid.');
    evidenceRefs(claim.evidence_refs, label + '.evidence_refs', true);
    if (claim.epistemic_status !== 'unknown' && claim.evidence_refs.length === 0) {
      fail(label + ' observed/inferred claims require evidence references.');
    }
  }
  return true;
}

export function buildMeasurementCandidate(packet, recordedAt, packetSha256, options = {}) {
  validateHeartbeatPacket(packet, options);
  if (!validUtc(recordedAt)) fail('recordedAt must be a valid UTC timestamp.');
  if (!SHA256.test(packetSha256)) fail('packetSha256 must be a 64-character SHA-256 digest.');
  const eventId = 'heartbeat-measurement-' +
    createHash('sha256').update(packet.packet_id).digest('hex').slice(0, 24);
  const evidence = [{
    kind: 'reviewed_heartbeat_packet',
    ref: 'packet:' + packet.packet_id,
    sha: packetSha256
  }, {
    kind: packet.report_source.source_kind,
    ref: packet.report_source.url_or_id,
    ...(packet.report_source.export_sha256 ? { sha: packet.report_source.export_sha256 } : {})
  }];
  for (const item of packet.evidence_refs) {
    evidence.push({ kind: item.source_kind, ref: item.ref, ...(item.sha256 ? { sha: item.sha256 } : {}) });
  }
  if (packet.report_source.export_sha256) {
    evidence.push({
      kind: 'heartbeat_report_export',
      ref: packet.report_source.url_or_id,
      sha: packet.report_source.export_sha256
    });
  }
  const event = {
    event_id: eventId,
    recorded_at: recordedAt,
    event_type: 'measurement',
    topic: 'heartbeat-scorecard',
    evidence,
    observed: 'Reviewed natural heartbeat ' + packet.heartbeat_id +
      ' for Profile ' + packet.profile + '; all 17 department entries were structurally validated.',
    interpretation: null,
    lesson: null,
    confidence: {
      level: 'not_assessed',
      rationale: 'This is a validated measurement candidate only; no causal lesson or improvement inference has been made.'
    },
    next_step: 'Review the measurement candidate and every evidence reference before appending it to the learning ledger.',
    safety: {
      scope: 'offline candidate preparation from an operator-reviewed heartbeat packet',
      production_changed: false,
      live_moltbook_actions: false,
      d1_writes: false,
      owner_approval_required_for_future_production_changes: true
    },
    supersedes: [],
    candidate_state: 'review_required',
    packet_id: packet.packet_id,
    packet_sha256: packetSha256,
    heartbeat_id: packet.heartbeat_id,
    profile: packet.profile,
    scheduled_at: packet.scheduled_at,
    started_at: packet.started_at,
    finished_at: packet.finished_at,
    reviewed_at: packet.reviewed_at,
    report_source: packet.report_source,
    measurement_policy_version: packet.measurement_policy_version,
    measurement_policy_effective_at: packet.measurement_policy_effective_at,
    measurement_window_start_heartbeat_id: packet.measurement_window_start_heartbeat_id,
    measurement_window_start_reviewed_at: packet.measurement_window_start_reviewed_at,
    department_measurements: packet.departments,
    public_activity: packet.public_activity,
    runtime: packet.runtime,
    resources: packet.resources,
    claims: packet.claims
  };
  validateLearningEvent(event);
  return event;
}

export function assertPacketNotAlreadyImported(packet, ledgerText) {
  const existing = parseLearningLedger(ledgerText);
  if (existing.some(event => event.packet_id === packet.packet_id)) fail('Duplicate packet_id already exists in the learning ledger.');
  if (existing.some(event => event.heartbeat_id === packet.heartbeat_id)) fail('This heartbeat_id already has a learning-ledger measurement; use a reviewed correction process.');
  return true;
}

export function prepareMeasurementCandidate(packet, recordedAt, packetSha256, ledgerText = '', options = {}) {
  validateHeartbeatPacket(packet, options);
  assertPacketNotAlreadyImported(packet, ledgerText);
  return buildMeasurementCandidate(packet, recordedAt, packetSha256, options);
}

function parseOptions(argv) {
  const result = { positionals: [], options: {} };
  for (let i = 0; i < argv.length; i++) {
    const value = argv[i];
    if (value.startsWith('--')) {
      const key = value.slice(2);
      if (!argv[i + 1] || argv[i + 1].startsWith('--')) fail('Missing value for --' + key + '.');
      result.options[key] = argv[++i];
    } else {
      result.positionals.push(value);
    }
  }
  return result;
}

function usage() {
  process.stderr.write(
    'Usage:\n' +
    '  node tools/rusty-learning-ledger/import-heartbeat-packet.mjs validate <packet.json> [--ledger <ledger.jsonl>]\n' +
    '  node tools/rusty-learning-ledger/import-heartbeat-packet.mjs prepare <packet.json> --ledger <ledger.jsonl> --output <candidate.json> --recorded-at <UTC timestamp>\n' +
    'Preparation emits a review-required candidate only; it never appends to the ledger.\n'
  );
}

async function main(argv) {
  const parsed = parseOptions(argv);
  const [command, packetPath] = parsed.positionals;
  if (!['validate', 'prepare'].includes(command) || !packetPath || parsed.positionals.length !== 2) {
    usage();
    process.exitCode = 2;
    return;
  }
  const absolutePacketPath = resolve(packetPath);
  const raw = readFileSync(absolutePacketPath);
  const packet = JSON.parse(raw.toString('utf8'));
  validateHeartbeatPacket(packet);
  const ledgerPath = parsed.options.ledger ? resolve(parsed.options.ledger) : null;
  if (command === 'prepare' && !ledgerPath) fail('prepare requires --ledger for duplicate-heartbeat checking.');
  const ledgerText = ledgerPath && existsSync(ledgerPath) ? readFileSync(ledgerPath, 'utf8') : '';
  if (command === 'validate') {
    if (ledgerPath) assertPacketNotAlreadyImported(packet, ledgerText);
    process.stdout.write('PASS: packet ' + packet.packet_id + ' is structurally valid; no ledger changes made.\n');
    return;
  }
  const output = parsed.options.output;
  const recordedAt = parsed.options['recorded-at'];
  if (!output || !recordedAt) fail('prepare requires --output and --recorded-at.');
  const candidate = prepareMeasurementCandidate(
    packet, recordedAt, createHash('sha256').update(raw).digest('hex'), ledgerText
  );
  const target = resolve(output);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(candidate, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  process.stdout.write('PASS: candidate ' + candidate.event_id + ' written for review; ledger unchanged.\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write('FAIL: ' + error.message + '\n');
    process.exitCode = 1;
  }
}
