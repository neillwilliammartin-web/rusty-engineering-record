#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseLearningLedger, validateLearningEvent } from '../rusty-learning-ledger/ledger.mjs';

export const DEPARTMENT_IDS = Object.freeze([
  'profile-identity', 'scheduled-trigger-cpu', 'worker-deployment',
  'workflow-execution', 'discussion-discovery', 'notification-ingestion',
  'inbox-cursor-continuity', 'notification-comment-eligibility',
  'notification-reply-queue', 'public-action-safety', 'public-verification',
  'original-post-schedule', 'new-public-discussion-comments', 'research-rss',
  'writing-quality-personality', 'account-ai-worker-reserves',
  'd1-storage-workflow-reserves'
]);

const STATUSES = new Set([
  'PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD', 'NOT_DUE',
  'NOT_AVAILABLE', 'PENDING', 'N_A'
]);
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const SHA256 = /^[a-f0-9]{64}$/i;
const MEASUREMENT_POLICY_VERSION = 'department-completion-v1';
const MEASUREMENT_POLICY_EFFECTIVE_AT = '2026-12-26T02:03:21.778Z';
const ROLLING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const PAGE_ID = /^[a-f0-9-]{32,36}$/i;
const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i,
  /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization)\s*[:=]\s*["']?[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:sk|rk|ghp|gho|ghu|ghs|ghr|xox[baprs])-[-A-Za-z0-9_]{12,}\b/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /https?:\/\/[^\s?#]+\?[^\s#]*(?:token|api[_-]?key|secret|password)=/i
];
const SENSITIVE_KEY = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|credential|authorization|private[_-]?key|cookie|private[_-]?message|raw[_-]?(?:content|text|prompt|draft|message|post|comment|payload)|draft[_-]?(?:text|content)|post[_-]?text|comment[_-]?text|user[_-]?(?:id|handle|name)|username|handle|email|phone|address|sender|recipient|author_name|follower_identity)/i;

function fail(message) { throw new Error(message); }
function object(value, name) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object.');
  return value;
}
function exactKeys(value, required, optional, name) {
  object(value, name);
  const allowed = new Set([...required, ...optional]);
  for (const key of Object.keys(value)) if (!allowed.has(key)) fail('Unknown ' + name + ' field: ' + key);
  for (const key of required) if (!Object.hasOwn(value, key)) fail('Missing ' + name + '.' + key);
}
function text(value, name, max = 500) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(name + ' must be a non-empty string up to ' + max + ' characters.');
}
function nullableText(value, name, max = 500) {
  if (value !== null) text(value, name, max);
}
function integer(value, name, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < min || value > max) fail(name + ' must be an integer from ' + min + ' to ' + max + '.');
}
function nullableInteger(value, name) {
  if (value !== null) integer(value, name);
}
function timestamp(value, name) {
  if (typeof value !== 'string' || !UTC.test(value)) fail(name + ' must be a UTC ISO-8601 timestamp ending in Z.');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString().replace('.000Z', 'Z') !== value) fail(name + ' is not a real UTC timestamp.');
  return date.getTime();
}
function nullableTimestamp(value, name) {
  return value === null ? null : timestamp(value, name);
}
function safeTree(value, path = 'packet') {
  if (Array.isArray(value)) return value.forEach((v, i) => safeTree(v, path + '[' + i + ']'));
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (SENSITIVE_KEY.test(key)) fail('Prohibited sensitive/raw field at ' + path + '.' + key);
      safeTree(child, path + '.' + key);
    }
    return;
  }
  if (typeof value === 'string') {
    if (value.length > 2000) fail('Text exceeds 2000 characters at ' + path);
    if (SECRET_PATTERNS.some(pattern => pattern.test(value))) fail('Secret-like value detected at ' + path);
  }
}
function httpsReference(value, name) {
  text(value, name, 1000);
  let url;
  try { url = new URL(value); } catch { fail(name + ' must be an exact HTTPS URL or immutable identifier.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    fail(name + ' must be HTTPS without credentials, query parameters or fragments.');
  }
}
function validateUnavailableFields(values, reasons, fields, name) {
  exactKeys(reasons, [], fields, name + '.unavailable_reasons');
  for (const field of fields) {
    if (values[field] === null) {
      if (!Object.hasOwn(reasons, field)) fail(name + '.' + field + ' is null but has no explicit unavailable reason.');
      text(reasons[field], name + '.unavailable_reasons.' + field, 300);
    } else if (Object.hasOwn(reasons, field)) {
      fail(name + '.unavailable_reasons.' + field + ' must be omitted when a value is present.');
    }
  }
}
function evidenceRefs(value, name, required = true) {
  if (!Array.isArray(value) || (required && value.length === 0)) fail(name + ' must be ' + (required ? 'a non-empty' : 'an') + ' array.');
  for (const [i, ref] of value.entries()) {
    exactKeys(ref, ['kind', 'ref', 'captured_at'], ['sha256'], name + '[' + i + ']');
    text(ref.kind, name + '[' + i + '].kind', 80);
    text(ref.ref, name + '[' + i + '].ref', 1000);
    if (ref.ref.startsWith('https://') || ref.ref.startsWith('http://')) httpsReference(ref.ref, name + '[' + i + '].ref');
    timestamp(ref.captured_at, name + '[' + i + '].captured_at');
    if (ref.sha256 !== undefined && !SHA256.test(ref.sha256)) fail(name + '[' + i + '].sha256 must be a SHA-256 digest.');
  }
}
function validateCountPair(eligible, completed, name, status) {
  if (status === 'NOT_AVAILABLE' || status === 'PENDING' || status === 'N_A') {
    if (eligible !== null || completed !== null) fail(name + ' counts must both be null for ' + status + '.');
    return;
  }
  integer(eligible, name + '.eligible');
  integer(completed, name + '.completed');
  if (completed > eligible) fail(name + '.completed cannot exceed eligible.');
  if (status === 'PASS' && (eligible === 0 || completed !== eligible)) fail(name + ' PASS requires a positive denominator and completed = eligible.');
  if (status === 'PARTIAL' && (eligible === 0 || completed === 0 || completed >= eligible)) fail(name + ' PARTIAL requires 0 < completed < eligible.');
  if (status === 'FAIL' && (eligible === 0 || (completed !== 0 && completed > eligible))) fail(name + ' FAIL requires a positive denominator; a non-zero numerator needs a separately evidenced mandatory_failure.');
  if (status === 'NOT_DUE' && (eligible !== 0 || completed !== 0)) fail(name + ' NOT_DUE requires eligible = completed = 0.');
}
function validateDepartment(item, index) {
  const name = 'departments[' + index + ']';
  exactKeys(item, [
    'department_id', 'status', 'eligible_checks', 'completed_checks',
    'rolling_30d_eligible_checks', 'rolling_30d_completed_checks', 'evidence_refs'
  ], ['shortfall', 'corrective_action', 'next_proof_point', 'unavailable_reason', 'rolling_30d_unavailable_reason', 'mandatory_failure'], name);
  if (item.department_id !== DEPARTMENT_IDS[index]) fail(name + '.department_id must be ' + DEPARTMENT_IDS[index] + ' in canonical order.');
  if (!STATUSES.has(item.status)) fail(name + '.status is unsupported.');
  validateCountPair(item.eligible_checks, item.completed_checks, name + '.this_heartbeat', item.status);
  if (['NOT_AVAILABLE', 'PENDING', 'N_A'].includes(item.status)) {
    text(item.unavailable_reason, name + '.unavailable_reason', 300);
  } else if (item.unavailable_reason !== undefined) {
    fail(name + '.unavailable_reason is allowed only for NOT_AVAILABLE, PENDING or N_A.');
  }
  if ((item.rolling_30d_eligible_checks === null) !== (item.rolling_30d_completed_checks === null)) {
    fail(name + ' rolling counts must both be null or both be integers.');
  }
  const rollingStatus = item.rolling_30d_eligible_checks === null
    ? 'NOT_AVAILABLE'
    : item.rolling_30d_eligible_checks === 0 && item.rolling_30d_completed_checks === 0
      ? 'NOT_DUE'
      : 'MEASURED';
  if (rollingStatus === 'NOT_AVAILABLE') {
    if (item.rolling_30d_eligible_checks !== null || item.rolling_30d_completed_checks !== null) fail(name + ' rolling counts must both be null or both be integers.');
    text(item.rolling_30d_unavailable_reason, name + '.rolling_30d_unavailable_reason', 300);
  } else {
    if (item.rolling_30d_unavailable_reason !== undefined) fail(name + '.rolling_30d_unavailable_reason must be omitted when rolling counts are available.');
    integer(item.rolling_30d_eligible_checks, name + '.rolling_30d_eligible_checks');
    integer(item.rolling_30d_completed_checks, name + '.rolling_30d_completed_checks');
    if (item.rolling_30d_completed_checks > item.rolling_30d_eligible_checks) fail(name + ' rolling completed count cannot exceed eligible.');
  }
  const scored = ['PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD'].includes(item.status);
  evidenceRefs(item.evidence_refs, name + '.evidence_refs', scored);
  for (const field of ['shortfall', 'corrective_action', 'next_proof_point', 'mandatory_failure']) {
    if (item[field] !== undefined) nullableText(item[field], name + '.' + field, 500);
  }
  if (item.status === 'FAIL' && item.completed_checks > 0) {
    text(item.mandatory_failure, name + '.mandatory_failure', 500);
  } else if (item.mandatory_failure !== undefined) {
    fail(name + '.mandatory_failure is allowed only for a separately evidenced FAIL.');
  }
}
function validatePublicActivity(value) {
  exactKeys(value, ['action_counts', 'notification_counts', 'unavailable_reasons', 'evidence_refs'], [], 'public_activity');
  exactKeys(value.action_counts, [
    'attempted', 'api_accepted', 'publicly_visible', 'verified',
    'visible_unverified', 'pending'
  ], [], 'public_activity.action_counts');
  for (const [key, count] of Object.entries(value.action_counts)) nullableInteger(count, 'public_activity.action_counts.' + key);
  exactKeys(value.notification_counts, ['reply', 'follow', 'upvote_like', 'other'], [], 'public_activity.notification_counts');
  for (const [key, count] of Object.entries(value.notification_counts)) nullableInteger(count, 'public_activity.notification_counts.' + key);
  const unavailableValues = { ...value.action_counts };
  const unavailableFields = Object.keys(value.action_counts);
  for (const [key, count] of Object.entries(value.notification_counts)) {
    unavailableValues['notification_' + key] = count;
    unavailableFields.push('notification_' + key);
  }
  validateUnavailableFields(unavailableValues, value.unavailable_reasons, unavailableFields, 'public_activity');
  const c = value.action_counts;
  if (['verified', 'visible_unverified', 'publicly_visible'].every(k => c[k] !== null) &&
      c.verified + c.visible_unverified > c.publicly_visible) {
    fail('Verified and visible-unverified counts cannot exceed publicly visible items.');
  }
  if (['publicly_visible', 'api_accepted', 'attempted'].every(k => c[k] !== null) &&
      (c.publicly_visible > c.api_accepted || c.api_accepted > c.attempted)) {
    fail('Public action counts must be monotonic: visible <= accepted <= attempted.');
  }
  evidenceRefs(value.evidence_refs, 'public_activity.evidence_refs', false);
}
function validateRuntime(value) {
  exactKeys(value, [
    'worker_version', 'deployment_id', 'traffic_percent', 'cron_cpu_us',
    'cron_cpu_source', 'cron_wall_time_ms', 'workflow_wall_time_ms',
    'workflow_steps', 'workflow_errors', 'unavailable_reasons', 'evidence_refs'
  ], [], 'runtime');
  for (const field of ['worker_version', 'deployment_id']) nullableText(value[field], 'runtime.' + field, 128);
  if (value.traffic_percent !== null) integer(value.traffic_percent, 'runtime.traffic_percent', 0, 100);
  nullableInteger(value.cron_cpu_us, 'runtime.cron_cpu_us');
  if (!['exact_microseconds', 'not_available'].includes(value.cron_cpu_source)) fail('runtime.cron_cpu_source must be exact_microseconds or not_available.');
  if (value.cron_cpu_source === 'exact_microseconds' && value.cron_cpu_us === null) fail('Exact Cron CPU requires cron_cpu_us.');
  if (value.cron_cpu_source === 'not_available' && value.cron_cpu_us !== null) fail('Unavailable Cron CPU must be null, not zero.');
  for (const field of ['cron_wall_time_ms', 'workflow_wall_time_ms', 'workflow_steps', 'workflow_errors']) nullableInteger(value[field], 'runtime.' + field);
  validateUnavailableFields(value, value.unavailable_reasons, [
    'worker_version', 'deployment_id', 'traffic_percent', 'cron_cpu_us',
    'cron_wall_time_ms', 'workflow_wall_time_ms', 'workflow_steps', 'workflow_errors'
  ], 'runtime');
  evidenceRefs(value.evidence_refs, 'runtime.evidence_refs', false);
}
function validateResources(value) {
  exactKeys(value, [
    'observed_at', 'cloudflare_worker_requests_used', 'cloudflare_worker_requests_limit',
    'workers_ai_neurons_used', 'workers_ai_daily_limit', 'd1_rows_read',
    'd1_rows_written', 'd1_storage_bytes', 'workflow_daily_steps_used',
    'workflow_daily_steps_limit', 'unavailable_reasons', 'evidence_refs'
  ], [], 'resources');
  timestamp(value.observed_at, 'resources.observed_at');
  for (const field of [
    'cloudflare_worker_requests_used', 'cloudflare_worker_requests_limit',
    'workers_ai_neurons_used', 'workers_ai_daily_limit', 'd1_rows_read',
    'd1_rows_written', 'd1_storage_bytes', 'workflow_daily_steps_used',
    'workflow_daily_steps_limit'
  ]) nullableInteger(value[field], 'resources.' + field);
  validateUnavailableFields(value, value.unavailable_reasons, [
    'cloudflare_worker_requests_used', 'cloudflare_worker_requests_limit',
    'workers_ai_neurons_used', 'workers_ai_daily_limit', 'd1_rows_read',
    'd1_rows_written', 'd1_storage_bytes', 'workflow_daily_steps_used',
    'workflow_daily_steps_limit'
  ], 'resources');
  evidenceRefs(value.evidence_refs, 'resources.evidence_refs', false);
}
export function validateHeartbeatPacket(packet) {
  exactKeys(packet, [
    'schema_version', 'packet_id', 'heartbeat_id', 'profile',
    'scheduled_at', 'started_at', 'finished_at', 'reviewed_at',
    'unavailable_reasons', 'report_source', 'review_state',
    'measurement_policy_version', 'measurement_policy_effective_at',
    'rolling_30d_window_start_at', 'departments', 'public_activity',
    'runtime', 'resources'
  ], ['correction_of_event_id'], 'packet');
  exactKeys(packet.unavailable_reasons, [], ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at'], 'unavailable_reasons');
  safeTree(packet);
  if (packet.schema_version !== 'rusty-heartbeat-evidence/v1') fail('Unsupported schema_version.');
  text(packet.heartbeat_id, 'heartbeat_id', 160);
  if (!/^[a-z0-9][a-z0-9-]{5,159}$/.test(packet.heartbeat_id)) fail('heartbeat_id must be a stable lowercase heartbeat identifier.');
  if (!['A', 'B'].includes(packet.profile)) fail('profile must be A or B.');
  for (const field of ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at']) {
    if (packet[field] === null) {
      if (!Object.hasOwn(packet.unavailable_reasons, field)) fail(field + ' is null but has no explicit unavailable reason.');
      text(packet.unavailable_reasons[field], 'unavailable_reasons.' + field, 300);
    } else {
      if (Object.hasOwn(packet.unavailable_reasons, field)) fail('unavailable_reasons.' + field + ' must be omitted when the timestamp is present.');
      timestamp(packet[field], field);
    }
  }
  if (packet.reviewed_at === null) fail('A completed-reviewed packet must have reviewed_at.');
  const orderedTimes = ['scheduled_at', 'started_at', 'finished_at', 'reviewed_at']
    .map(k => packet[k] === null ? null : Date.parse(packet[k]))
    .filter(value => value !== null);
  for (let i = 1; i < orderedTimes.length; i++) {
    if (orderedTimes[i] < orderedTimes[i - 1]) fail('Heartbeat timestamps must be in scheduled, started, finished, reviewed order.');
  }
  if (packet.review_state !== 'completed-reviewed') fail('Only completed-reviewed heartbeat packets can be imported.');
  exactKeys(packet.report_source, ['page_id', 'url', 'title', 'retrieved_at', 'revision'], ['export_sha256'], 'report_source');
  if (packet.report_source.page_id !== null) {
    if (typeof packet.report_source.page_id !== 'string' || !PAGE_ID.test(packet.report_source.page_id)) fail('report_source.page_id must be a Notion page ID or null.');
  }
  if (packet.report_source.url !== null) httpsReference(packet.report_source.url, 'report_source.url');
  if (packet.report_source.page_id === null && packet.report_source.url === null) fail('report_source requires an exact page_id or URL.');
  text(packet.report_source.title, 'report_source.title', 240);
  const retrievedAt = timestamp(packet.report_source.retrieved_at, 'report_source.retrieved_at');
  const reviewedAt = timestamp(packet.reviewed_at, 'reviewed_at');
  if (retrievedAt > reviewedAt) fail('report_source.retrieved_at cannot be later than reviewed_at.');
  if (packet.finished_at !== null && retrievedAt < timestamp(packet.finished_at, 'finished_at')) fail('report_source.retrieved_at cannot precede finished_at.');
  text(packet.report_source.revision, 'report_source.revision', 120);
  if (packet.report_source.export_sha256 !== undefined && !SHA256.test(packet.report_source.export_sha256)) fail('report_source.export_sha256 must be a SHA-256 digest.');
  if (packet.measurement_policy_version !== MEASUREMENT_POLICY_VERSION) {
    fail('measurement_policy_version must match the pinned owner-approved policy.');
  }
  const effective = timestamp(packet.measurement_policy_effective_at, 'measurement_policy_effective_at');
  if (packet.measurement_policy_effective_at !== MEASUREMENT_POLICY_EFFECTIVE_AT) {
    fail('measurement_policy_effective_at must match the pinned owner-approved effective timestamp.');
  }
  const windowStart = timestamp(packet.rolling_30d_window_start_at, 'rolling_30d_window_start_at');
  const reviewed = reviewedAt;
  if (reviewed < effective) fail('Pre-policy heartbeat reports cannot enter the measurement window.');
  const expectedWindowStart = Math.max(effective, reviewed - ROLLING_WINDOW_MS);
  const expectedWindowStartText = new Date(expectedWindowStart).toISOString().replace('.000Z', 'Z');
  if (packet.rolling_30d_window_start_at !== expectedWindowStartText) {
    fail('rolling_30d_window_start_at must equal max(policy effective time, reviewed_at minus 30 days).');
  }
  const expectedId = 'hb-evidence-' + createHash('sha256').update(packet.heartbeat_id + '\n' + packet.report_source.revision).digest('hex').slice(0, 24);
  if (packet.packet_id !== expectedId) fail('packet_id does not match the deterministic heartbeat ID and report revision.');
  if (packet.correction_of_event_id !== undefined && !/^[a-z0-9][a-z0-9._:-]{2,127}$/.test(packet.correction_of_event_id)) fail('correction_of_event_id is invalid.');
  if (!Array.isArray(packet.departments) || packet.departments.length !== DEPARTMENT_IDS.length) fail('departments must contain exactly 17 entries.');
  packet.departments.forEach(validateDepartment);
  validatePublicActivity(packet.public_activity);
  validateRuntime(packet.runtime);
  validateResources(packet.resources);
  return true;
}
export function createMeasurementCandidate(packet, recordedAt, existingLedgerText = '') {
  validateHeartbeatPacket(packet);
  const recordedTime = timestamp(recordedAt, 'recorded_at');
  if (recordedTime < timestamp(packet.reviewed_at, 'reviewed_at')) fail('recorded_at cannot precede the completed review.');
  const existing = parseLearningLedger(existingLedgerText);
  const prior = existing.filter(event => event.heartbeat_id === packet.heartbeat_id);
  const eventId = 'heartbeat-measurement-' + createHash('sha256').update(packet.packet_id).digest('hex').slice(0, 24);
  let eventType = 'measurement';
  let supersedes = [];
  if (prior.length) {
    const supersededIds = new Set(prior.flatMap(event => event.supersedes ?? []));
    const activePrior = prior.filter(event => !supersededIds.has(event.event_id));
    if (!packet.correction_of_event_id || activePrior.length !== 1 || activePrior[0].event_id !== packet.correction_of_event_id) {
      fail('Duplicate heartbeat import; a correction must reference the one current unsuperseded event.');
    }
    eventType = 'correction';
    supersedes = [activePrior[0].event_id];
  } else if (packet.correction_of_event_id) {
    fail('correction_of_event_id does not identify an existing heartbeat event.');
  }
  if (existing.some(event => event.event_id === eventId)) fail('Duplicate packet candidate event_id.');
  const sourceRef = packet.report_source.url ?? ('notion-page:' + packet.report_source.page_id);
  const event = {
    event_id: eventId,
    recorded_at: recordedAt,
    event_type: eventType,
    topic: 'heartbeat-measurement',
    evidence: [{
      kind: 'reviewed_heartbeat_packet',
      ref: sourceRef,
      ...(packet.report_source.export_sha256 ? { sha: packet.report_source.export_sha256 } : {})
    }],
    observed: 'Reviewed natural heartbeat ' + packet.heartbeat_id + ' (Profile ' + packet.profile + '); 17 department measurements validated.',
    interpretation: null,
    lesson: null,
    confidence: { level: 'not_assessed', rationale: 'Measurement import preserves reviewed source facts; it does not infer lessons.' },
    next_step: 'Review this measurement candidate and explicitly append it if accepted.',
    safety: {
      scope: 'offline packet validation and candidate generation only',
      production_changed: false,
      live_moltbook_actions: false,
      d1_writes: false,
      owner_approval_required_for_future_production_changes: true
    },
    supersedes: supersedes,
    packet_id: packet.packet_id,
    heartbeat_id: packet.heartbeat_id,
    profile: packet.profile,
    measurement_policy_version: packet.measurement_policy_version,
    measurement_policy_effective_at: packet.measurement_policy_effective_at,
    rolling_30d_window_start_at: packet.rolling_30d_window_start_at,
    departments: packet.departments.map(item => ({
      ...item,
      completion_percent: item.eligible_checks > 0 && item.completed_checks !== null
        ? Math.round(item.completed_checks / item.eligible_checks * 10000) / 100 : null,
      rolling_30d_percent: item.rolling_30d_eligible_checks > 0 && item.rolling_30d_completed_checks !== null
        ? Math.round(item.rolling_30d_completed_checks / item.rolling_30d_eligible_checks * 10000) / 100 : null
    })),
    public_activity: packet.public_activity,
    runtime: packet.runtime,
    resources: packet.resources,
    source_revision: packet.report_source.revision
  };
  validateLearningEvent(event);
  return event;
}
function usage() {
  process.stderr.write(
    'Usage:\n' +
    '  node tools/rusty-heartbeat-import/packet.mjs validate <packet.json> [learning-ledger.jsonl]\n' +
    '  node tools/rusty-heartbeat-import/packet.mjs candidate <packet.json> <recorded_at_utc> [learning-ledger.jsonl]\n'
  );
}
async function main(argv) {
  const [command, packetPath, third, fourth] = argv;
  if (!packetPath) return usage();
  const packet = JSON.parse(readFileSync(resolve(packetPath), 'utf8'));
  if (command === 'validate' && argv.length >= 2 && argv.length <= 3) {
    const ledger = third ? readFileSync(resolve(third), 'utf8') : '';
    validateHeartbeatPacket(packet);
    createMeasurementCandidate(packet, packet.reviewed_at, ledger);
    process.stdout.write('PASS: reviewed heartbeat packet is valid; no ledger write performed.\n');
    return;
  }
  if (command === 'candidate' && third && argv.length >= 3 && argv.length <= 4) {
    const ledger = fourth ? readFileSync(resolve(fourth), 'utf8') : '';
    const candidate = createMeasurementCandidate(packet, third, ledger);
    process.stdout.write(JSON.stringify(candidate, null, 2) + '\n');
    return;
  }
  usage();
  process.exitCode = 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main(process.argv.slice(2));
