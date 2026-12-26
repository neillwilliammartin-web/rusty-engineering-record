#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  parseLearningLedger,
  validateLearningEvent
} from './ledger.mjs';

export const PACKET_SCHEMA = 'rusty-heartbeat-evidence/v1';
export const MEASUREMENT_POLICY = Object.freeze({
  version: 'department-completion-v1',
  effectiveAt: '2026-12-26T02:03:21.778Z',
  source: 'https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f'
});

export const DEPARTMENT_IDS = Object.freeze([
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
]);

const STATUSES = new Set([
  'PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD', 'NOT_DUE',
  'NOT_AVAILABLE', 'PENDING', 'N_A'
]);
const CONFIDENCE = new Set(['high', 'medium', 'low', 'not_assessed']);
const ID_PATTERN = /^[a-z0-9][a-z0-9._:-]{2,127}$/;
const UUID_PATTERN = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const FORBIDDEN_KEYS = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|credential|authorization|private[_-]?key|cookie|private[_-]?data|private[_-]?message|raw[_-]?(?:content|text|prompt|draft|message|post|comment|notification|payload)|draft[_-]?(?:text|content)|post[_-]?text|comment[_-]?text|user[_-]?(?:id|handle|name)|username|handle|email|phone|address|sender[_-]?id)/i;
const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization)\s*[:=]\s*["']?[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:sk|rk|ghp|gho|ghu|ghs|ghr|xox[baprs])-[-A-Za-z0-9_]{12,}\b/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /https?:\/\/[^\s?#]+\?[^\s#]*(?:token|api[_-]?key|secret|password)=/i
];
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

function fail(message) {
  throw new Error(message);
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value, allowed, required, label) {
  if (!isObject(value)) fail(label + ' must be an object.');
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail('Unknown ' + label + ' field: ' + key);
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) fail('Missing ' + label + ' field: ' + key);
  }
}

function assertSafeTree(value, path = 'packet') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertSafeTree(item, path + '[' + index + ']'));
    return;
  }
  if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.test(key)) fail('Prohibited sensitive/raw field at ' + path + '.' + key);
      assertSafeTree(child, path + '.' + key);
    }
    return;
  }
  if (typeof value === 'string') {
    if (value.length > 1000) fail('Text exceeds the 1000-character packet limit at ' + path);
    if (SECRET_PATTERNS.some(pattern => pattern.test(value)) || EMAIL_PATTERN.test(value) || HANDLE_PATTERN.test(value)) {
      fail('Secret-like or personal value detected at ' + path);
    }
  }
}

function validUtc(value) {
  if (typeof value !== 'string' || !UTC_PATTERN.test(value)) return false;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return false;
  const canonical = parsed.toISOString().replace(/\.000Z$/, 'Z');
  return canonical === value;
}

function requireTimestamp(value, label, nullable = false) {
  if (nullable && value === null) return;
  if (!validUtc(value)) fail(label + ' must be a valid UTC ISO-8601 timestamp ending in Z.');
}

function requireText(value, label, max = 500, nullable = false) {
  if (nullable && value === null) return;
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    fail(label + ' must be a non-empty string of at most ' + max + ' characters.');
  }
}

function count(value, label, nullable = false) {
  if (nullable && value === null) return;
  if (!Number.isSafeInteger(value) || value < 0) fail(label + ' must be a non-negative integer' + (nullable ? ' or null.' : '.'));
}

function validateEvidenceRefs(refs, label, allowEmpty = false) {
  if (!Array.isArray(refs) || (!allowEmpty && refs.length === 0)) {
    fail(label + ' must be an array' + (allowEmpty ? '.' : ' containing at least one reference.'));
  }
  for (const [index, item] of refs.entries()) {
    exactKeys(item, ['kind', 'ref', 'observed_at'], ['kind', 'ref'], label + '[' + index + ']');
    requireText(item.kind, label + '[' + index + '].kind', 80);
    requireText(item.ref, label + '[' + index + '].ref', 500);
    if (item.observed_at !== undefined) requireTimestamp(item.observed_at, label + '[' + index + '].observed_at');
  }
}

function validateDepartment(item, index) {
  const label = 'departments[' + index + ']';
  exactKeys(
    item,
    ['department_id', 'status', 'eligible_checks', 'completed_checks',
      'rolling_30d_eligible_checks', 'rolling_30d_completed_checks',
      'evidence_refs', 'shortfall', 'corrective_action', 'next_proof_point'],
    ['department_id', 'status', 'eligible_checks', 'completed_checks',
      'rolling_30d_eligible_checks', 'rolling_30d_completed_checks',
      'evidence_refs', 'shortfall', 'corrective_action', 'next_proof_point'],
    label
  );
  if (!DEPARTMENT_IDS.includes(item.department_id)) fail(label + ' has an unknown department_id.');
  if (!STATUSES.has(item.status)) fail(label + ' has an unsupported status.');

  count(item.eligible_checks, label + '.eligible_checks', true);
  count(item.completed_checks, label + '.completed_checks', true);
  count(item.rolling_30d_eligible_checks, label + '.rolling_30d_eligible_checks', true);
  count(item.rolling_30d_completed_checks, label + '.rolling_30d_completed_checks', true);
  validateEvidenceRefs(item.evidence_refs, label + '.evidence_refs', true);

  for (const field of ['shortfall', 'corrective_action', 'next_proof_point']) {
    if (item[field] !== null) requireText(item[field], label + '.' + field, 500);
  }

  const eligible = item.eligible_checks;
  const completed = item.completed_checks;
  if (item.status === 'NOT_AVAILABLE' || item.status === 'PENDING') {
    if (eligible !== null && completed !== null) fail(label + ' cannot mark fully evidenced counts as unavailable/pending.');
  } else if (item.status === 'N_A') {
    if (eligible !== null || completed !== null) fail(label + ' N_A must not carry a completion denominator or numerator.');
  } else {
    if (eligible === null || completed === null) fail(label + ' requires evidenced integer numerator and denominator.');
    if (completed > eligible) fail(label + ' completed_checks cannot exceed eligible_checks.');
    if (eligible === 0 && (item.status !== 'NOT_DUE' || completed !== 0)) {
      fail(label + ' zero eligible checks must be NOT_DUE with 0 completed.');
    }
    if (eligible > 0 && item.status === 'NOT_DUE') fail(label + ' NOT_DUE requires zero eligible checks.');
    if (item.status === 'PASS' && (eligible === 0 || completed !== eligible)) {
      fail(label + ' PASS requires every eligible check to be completed.');
    }
    if (item.status === 'PARTIAL' && !(eligible > 0 && completed > 0 && completed < eligible)) {
      fail(label + ' PARTIAL requires some, but not all, eligible checks to be completed.');
    }
    if (item.status === 'FAIL' && !(eligible > 0 && completed === 0)) {
      fail(label + ' FAIL requires zero completed eligible checks; otherwise use PARTIAL.');
    }
    if (item.status === 'SAFE_HOLD' &&
        !(item.department_id === 'public-action-safety' && eligible > 0 && completed === eligible)) {
      fail(label + ' SAFE_HOLD is only for completed public-action safety checks.');
    }
  }

  const rollingEligible = item.rolling_30d_eligible_checks;
  const rollingCompleted = item.rolling_30d_completed_checks;
  if ((rollingEligible === null) !== (rollingCompleted === null)) {
    fail(label + ' rolling 30-day numerator and denominator must both be present or both be null.');
  }
  if (rollingEligible !== null) {
    if (rollingCompleted > rollingEligible) fail(label + ' rolling completed checks cannot exceed eligible checks.');
    if (rollingEligible === 0 && rollingCompleted !== 0) fail(label + ' zero rolling denominator requires zero completed.');
  }
  if ((eligible !== null && eligible > 0) || (rollingEligible !== null && rollingEligible > 0)) {
    if (item.evidence_refs.length === 0) fail(label + ' scored counts require at least one evidence reference.');
  }
  if (['PARTIAL', 'FAIL', 'NOT_AVAILABLE', 'PENDING'].includes(item.status) &&
      item.shortfall === null) {
    fail(label + ' shortfall/reason is required for this status.');
  }
  return item;
}

function validatePublicActivity(value) {
  exactKeys(value,
    ['attempted', 'api_accepted', 'publicly_visible', 'rendered_verified',
      'visible_unverified', 'pending', 'evidence_refs'],
    ['attempted', 'api_accepted', 'publicly_visible', 'rendered_verified',
      'visible_unverified', 'pending', 'evidence_refs'],
    'public_activity');
  for (const field of ['attempted', 'api_accepted', 'publicly_visible',
    'rendered_verified', 'visible_unverified', 'pending']) count(value[field], 'public_activity.' + field, true);
  validateEvidenceRefs(value.evidence_refs, 'public_activity.evidence_refs', true);
  const visible = value.publicly_visible;
  if (value.rendered_verified !== null && visible !== null && value.rendered_verified > visible) {
    fail('Rendered Verified count cannot exceed publicly visible count.');
  }
  if (value.visible_unverified !== null && visible !== null && value.visible_unverified > visible) {
    fail('Visible-unverified count cannot exceed publicly visible count.');
  }
  if (value.rendered_verified !== null && value.visible_unverified !== null &&
      value.rendered_verified + value.visible_unverified > (visible ?? Number.MAX_SAFE_INTEGER)) {
    fail('Verified and visible-unverified counts cannot exceed total visible count.');
  }
}

function validateRuntime(value) {
  exactKeys(value,
    ['worker_version', 'deployment_id', 'traffic_percent', 'scheduled_cpu_precision',
      'scheduled_cpu_us', 'scheduled_cpu_rounded_ms', 'scheduled_cpu_source',
      'cpu_unavailable_reason', 'wall_time_ms', 'workflow_duration_ms',
      'workflow_steps_completed', 'workflow_steps_total', 'workflow_errors'],
    ['worker_version', 'deployment_id', 'traffic_percent', 'scheduled_cpu_precision',
      'scheduled_cpu_us', 'scheduled_cpu_rounded_ms', 'scheduled_cpu_source',
      'cpu_unavailable_reason', 'wall_time_ms', 'workflow_duration_ms',
      'workflow_steps_completed', 'workflow_steps_total', 'workflow_errors'],
    'runtime');
  for (const field of ['worker_version', 'deployment_id', 'scheduled_cpu_source', 'cpu_unavailable_reason']) {
    if (value[field] !== null) requireText(value[field], 'runtime.' + field, 200);
  }
  if (value.traffic_percent !== null &&
      (typeof value.traffic_percent !== 'number' || value.traffic_percent < 0 || value.traffic_percent > 100)) {
    fail('runtime.traffic_percent must be 0–100 or null.');
  }
  for (const field of ['scheduled_cpu_us', 'scheduled_cpu_rounded_ms', 'wall_time_ms',
    'workflow_duration_ms', 'workflow_steps_completed', 'workflow_steps_total', 'workflow_errors']) {
    count(value[field], 'runtime.' + field, true);
  }
  if (!['exact_us', 'rounded_ms', 'not_available'].includes(value.scheduled_cpu_precision)) {
    fail('runtime.scheduled_cpu_precision is unsupported.');
  }
  if (value.scheduled_cpu_precision === 'exact_us' &&
      (value.scheduled_cpu_us === null || value.scheduled_cpu_rounded_ms !== null || value.scheduled_cpu_source === null)) {
    fail('Exact CPU requires cpu_time_us and its source, with no rounded substitute.');
  }
  if (value.scheduled_cpu_precision === 'rounded_ms' &&
      (value.scheduled_cpu_us !== null || value.scheduled_cpu_rounded_ms === null || value.scheduled_cpu_source === null)) {
    fail('Rounded CPU must remain explicitly in milliseconds and must not populate cpu_time_us.');
  }
  if (value.scheduled_cpu_precision === 'not_available' &&
      (value.scheduled_cpu_us !== null || value.scheduled_cpu_rounded_ms !== null || value.cpu_unavailable_reason === null)) {
    fail('Unavailable CPU requires null values and an explicit reason.');
  }
  if (value.workflow_steps_completed !== null && value.workflow_steps_total !== null &&
      value.workflow_steps_completed > value.workflow_steps_total) {
    fail('Workflow completed steps cannot exceed total steps.');
  }
}

function validateResources(value) {
  const fields = [
    'cloudflare_ai_used', 'cloudflare_ai_limit', 'worker_requests_used',
    'worker_requests_limit', 'd1_rows_read', 'd1_rows_written',
    'd1_storage_bytes', 'workflow_steps_projected', 'workflow_steps_limit',
    'internal_research_used', 'internal_research_limit',
    'internal_reply_used', 'internal_reply_limit'
  ];
  exactKeys(value, fields, fields, 'resources');
  for (const field of fields) count(value[field], 'resources.' + field, true);
  for (const [used, limit] of [
    ['cloudflare_ai_used', 'cloudflare_ai_limit'],
    ['worker_requests_used', 'worker_requests_limit'],
    ['workflow_steps_projected', 'workflow_steps_limit'],
    ['internal_research_used', 'internal_research_limit'],
    ['internal_reply_used', 'internal_reply_limit']
  ]) {
    if ((value[used] === null) !== (value[limit] === null)) {
      fail('Resource usage and limit must both be present or both be null: ' + used + '.');
    }
  }
}

function validateNotifications(value) {
  exactKeys(value, ['reply', 'follow', 'upvote', 'other'],
    ['reply', 'follow', 'upvote', 'other'], 'notifications');
  for (const field of ['reply', 'follow', 'upvote', 'other']) {
    count(value[field], 'notifications.' + field, true);
  }
}

function validateClaims(value, label, isInference = false) {
  if (!Array.isArray(value)) fail(label + ' must be an array.');
  for (const [index, item] of value.entries()) {
    const allowed = isInference ? ['claim', 'confidence', 'evidence_refs'] : ['claim', 'evidence_refs'];
    exactKeys(item, allowed, allowed, label + '[' + index + ']');
    requireText(item.claim, label + '[' + index + '].claim', 500);
    validateEvidenceRefs(item.evidence_refs, label + '[' + index + '].evidence_refs');
    if (isInference && !CONFIDENCE.has(item.confidence)) fail(label + '[' + index + '].confidence is unsupported.');
  }
}

function validateUnknowns(value) {
  if (!Array.isArray(value)) fail('unknowns must be an array.');
  for (const [index, item] of value.entries()) {
    exactKeys(item, ['topic', 'reason'], ['topic', 'reason'], 'unknowns[' + index + ']');
    requireText(item.topic, 'unknowns[' + index + '].topic', 120);
    requireText(item.reason, 'unknowns[' + index + '].reason', 500);
  }
}

export function validateHeartbeatPacket(packet) {
  exactKeys(packet,
    ['schema_version', 'packet_id', 'report_revision', 'heartbeat_id', 'profile',
      'scheduled_at', 'started_at', 'finished_at', 'prepared_at', 'reviewed_at',
      'timestamp_unavailable_reasons', 'review_state', 'report_source',
      'measurement_policy', 'departments', 'public_activity', 'runtime',
      'resources', 'notifications', 'observed_facts', 'inferences', 'unknowns'],
    ['schema_version', 'packet_id', 'report_revision', 'heartbeat_id', 'profile',
      'scheduled_at', 'started_at', 'finished_at', 'prepared_at', 'reviewed_at',
      'timestamp_unavailable_reasons', 'review_state', 'report_source',
      'measurement_policy', 'departments', 'public_activity', 'runtime',
      'resources', 'notifications', 'observed_facts', 'inferences', 'unknowns'],
    'packet');
  assertSafeTree(packet);
  if (packet.schema_version !== PACKET_SCHEMA) fail('Unsupported packet schema_version.');
  if (!Number.isSafeInteger(packet.report_revision) || packet.report_revision !== 1) {
    fail('V1 supports report_revision 1 only; use a separately reviewed correction for revisions.');
  }
  if (typeof packet.heartbeat_id !== 'string' ||
      !/^rusty-online-\d{17}$/.test(packet.heartbeat_id)) {
    fail('heartbeat_id must be the exact natural Rusty heartbeat ID.');
  }
  if (packet.packet_id !== packet.heartbeat_id + '-r1' || !ID_PATTERN.test(packet.packet_id)) {
    fail('packet_id must be the deterministic heartbeat_id plus -r1.');
  }
  if (!['A', 'B'].includes(packet.profile)) fail('profile must be A or B.');
  for (const field of ['scheduled_at', 'prepared_at', 'reviewed_at']) {
    requireTimestamp(packet[field], field);
  }
  for (const field of ['started_at', 'finished_at']) requireTimestamp(packet[field], field, true);
  exactKeys(packet.timestamp_unavailable_reasons,
    ['started_at', 'finished_at'], ['started_at', 'finished_at'], 'timestamp_unavailable_reasons');
  for (const field of ['started_at', 'finished_at']) {
    const reason = packet.timestamp_unavailable_reasons[field];
    if (packet[field] === null) requireText(reason, 'timestamp_unavailable_reasons.' + field, 300);
    else if (reason !== null) fail('Timestamp-unavailable reason must be null when ' + field + ' is present.');
  }
  if (packet.started_at && packet.started_at < packet.scheduled_at) fail('started_at cannot precede scheduled_at.');
  if (packet.finished_at && packet.started_at && packet.finished_at < packet.started_at) fail('finished_at cannot precede started_at.');
  if (packet.finished_at && packet.reviewed_at < packet.finished_at) fail('reviewed_at cannot precede finished_at.');
  if (packet.reviewed_at > packet.prepared_at) fail('prepared_at cannot precede reviewed_at.');
  if (packet.review_state !== 'completed-reviewed') fail('Only completed-reviewed heartbeat reports may be imported.');

  exactKeys(packet.report_source,
    ['kind', 'page_id', 'page_url', 'title', 'retrieved_at', 'export_sha256'],
    ['kind', 'page_id', 'page_url', 'title', 'retrieved_at', 'export_sha256'],
    'report_source');
  if (packet.report_source.kind !== 'notion-page-export') fail('report_source.kind must be notion-page-export.');
  if (!UUID_PATTERN.test(packet.report_source.page_id)) fail('report_source.page_id must be a Notion page UUID.');
  requireText(packet.report_source.page_url, 'report_source.page_url', 500);
  const sourceUrl = new URL(packet.report_source.page_url);
  if (sourceUrl.protocol !== 'https:' || !['app.notion.com', 'www.notion.so', 'notion.so'].includes(sourceUrl.hostname)) {
    fail('report_source.page_url must be an HTTPS Notion page URL.');
  }
  if (!sourceUrl.pathname.toLowerCase().includes(packet.report_source.page_id.replace(/-/g, '').toLowerCase())) {
    fail('report_source.page_url must identify the supplied page_id.');
  }
  requireText(packet.report_source.title, 'report_source.title', 300);
  requireTimestamp(packet.report_source.retrieved_at, 'report_source.retrieved_at');
  if (packet.report_source.retrieved_at < packet.reviewed_at || packet.prepared_at < packet.report_source.retrieved_at) {
    fail('Report retrieval must follow review and precede packet preparation.');
  }
  if (packet.report_source.export_sha256 !== null &&
      (typeof packet.report_source.export_sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(packet.report_source.export_sha256))) {
    fail('report_source.export_sha256 must be a SHA-256 digest or null.');
  }

  exactKeys(packet.measurement_policy, ['version', 'effective_at'], ['version', 'effective_at'], 'measurement_policy');
  if (packet.measurement_policy.version !== MEASUREMENT_POLICY.version ||
      packet.measurement_policy.effective_at !== MEASUREMENT_POLICY.effectiveAt) {
    fail('measurement_policy must match the pinned owner-approved policy version and effective timestamp.');
  }
  if (packet.scheduled_at <= MEASUREMENT_POLICY.effectiveAt ||
      packet.reviewed_at <= MEASUREMENT_POLICY.effectiveAt) {
    fail('Pre-policy heartbeat reports cannot be imported into the new department measurement window.');
  }

  if (!Array.isArray(packet.departments) || packet.departments.length !== DEPARTMENT_IDS.length) {
    fail('Packet must contain exactly 17 department records.');
  }
  const departmentIds = packet.departments.map(item => item?.department_id);
  if (new Set(departmentIds).size !== DEPARTMENT_IDS.length ||
      DEPARTMENT_IDS.some(id => !departmentIds.includes(id))) {
    fail('Packet must contain each approved department exactly once.');
  }
  packet.departments.forEach(validateDepartment);
  validatePublicActivity(packet.public_activity);
  validateRuntime(packet.runtime);
  validateResources(packet.resources);
  validateNotifications(packet.notifications);
  validateClaims(packet.observed_facts, 'observed_facts');
  validateClaims(packet.inferences, 'inferences', true);
  validateUnknowns(packet.unknowns);
  return true;
}

export function packetToLearningEvent(packet) {
  validateHeartbeatPacket(packet);
  const event = {
    event_id: 'heartbeat-evidence-' + packet.heartbeat_id,
    recorded_at: packet.prepared_at,
    event_type: 'measurement',
    topic: 'heartbeat-evidence',
    evidence: [
      { kind: 'heartbeat_report', ref: packet.report_source.page_url },
      { kind: 'natural_heartbeat', ref: packet.heartbeat_id }
    ],
    observed: 'Completed-reviewed natural heartbeat ' + packet.heartbeat_id +
      ' (' + packet.profile + ') was converted into a structured evidence observation.',
    interpretation: packet.inferences.length
      ? packet.inferences.map(item => item.claim).join(' | ').slice(0, 1900)
      : null,
    lesson: null,
    confidence: {
      level: 'not_assessed',
      rationale: 'The importer validates the reviewed packet structure; it does not independently verify the operational claims or create a lesson.'
    },
    next_step: 'Review this candidate observation and append it manually only after approval.',
    safety: {
      scope: 'local offline reviewed-report packet import',
      production_changed: false,
      live_moltbook_actions: false,
      d1_writes: false,
      owner_approval_required_for_future_production_changes: true
    },
    supersedes: [],
    packet_id: packet.packet_id,
    heartbeat_id: packet.heartbeat_id,
    profile: packet.profile,
    scheduled_at: packet.scheduled_at,
    started_at: packet.started_at,
    finished_at: packet.finished_at,
    reviewed_at: packet.reviewed_at,
    measurement_policy: packet.measurement_policy,
    report_source: packet.report_source,
    department_measurements: packet.departments.map(item => ({
      ...item,
      completion_percent: item.eligible_checks > 0 && item.completed_checks !== null
        ? Number((item.completed_checks / item.eligible_checks * 100).toFixed(2))
        : null,
      rolling_30d_percent: item.rolling_30d_eligible_checks > 0
        ? Number((item.rolling_30d_completed_checks / item.rolling_30d_eligible_checks * 100).toFixed(2))
        : null
    })),
    public_activity: packet.public_activity,
    runtime: packet.runtime,
    resources: packet.resources,
    notifications: packet.notifications,
    observed_facts: packet.observed_facts,
    inferences: packet.inferences,
    unknowns: packet.unknowns
  };
  validateLearningEvent(event);
  return event;
}

function readPacket(filePath) {
  const text = readFileSync(resolve(filePath), 'utf8');
  let packet;
  try {
    packet = JSON.parse(text);
  } catch {
    fail('Packet file is not valid JSON.');
  }
  return packet;
}

function readExistingLedger(filePath) {
  if (!filePath) fail('A local --ledger path is required for duplicate-safe preview.');
  const events = parseLearningLedger(readFileSync(resolve(filePath), 'utf8'));
  return events;
}

export function createPacketPreview(packet, ledgerText) {
  const event = packetToLearningEvent(packet);
  if (typeof ledgerText !== 'string') fail('Existing ledger text is required for duplicate-safe preview.');
  const existing = parseLearningLedger(ledgerText);
  if (existing.some(item => item.heartbeat_id === packet.heartbeat_id ||
      item.packet_id === packet.packet_id || item.event_id === event.event_id)) {
    fail('This heartbeat or packet already exists in the learning ledger; no candidate emitted.');
  }
  return event;
}

function usage() {
  process.stderr.write(
    'Usage:\n' +
    '  node tools/rusty-learning-ledger/heartbeat-packet.mjs validate <packet.json>\n' +
    '  node tools/rusty-learning-ledger/heartbeat-packet.mjs preview <packet.json> --ledger <learning-ledger.jsonl>\n'
  );
}

async function main(argv) {
  const [command, packetPath, ...rest] = argv;
  if (!command || !packetPath) {
    usage();
    process.exitCode = 2;
    return;
  }
  const packet = readPacket(packetPath);
  if (command === 'validate' && rest.length === 0) {
    validateHeartbeatPacket(packet);
    packetToLearningEvent(packet);
    process.stdout.write('PASS: reviewed heartbeat packet validated; ledger was not changed.\n');
    return;
  }
  if (command === 'preview' && rest.length === 2 && rest[0] === '--ledger') {
    const ledgerText = readFileSync(resolve(rest[1]), 'utf8');
    const candidate = createPacketPreview(packet, ledgerText);
    process.stdout.write(JSON.stringify(candidate, null, 2) + '\n');
    return;
  }
  usage();
  process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main(process.argv.slice(2));
}
