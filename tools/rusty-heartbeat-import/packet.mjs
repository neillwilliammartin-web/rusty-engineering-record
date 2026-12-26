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

const ROLLING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export const MEASUREMENT_POLICY = Object.freeze({
  version: 'department-completion-v1',
  effectiveAt: '2026-12-26T02:03:21.778Z',
  controlBoardUrl: 'https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f'
});

const STATUSES = new Set([
  'PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD', 'NOT_DUE',
  'NOT_AVAILABLE', 'PENDING', 'N_A'
]);
const CONFIDENCE = new Set(['high', 'medium', 'low', 'not_assessed']);
const EVIDENCE_KINDS = new Set(['heartbeat_report', 'reporting_standard', 'engineering_event', 'public_readback', 'public_verified_badge', 'moltbook_public_readback', 'moltbook_verified_badge', 'scheduled_cron_cpu', 'worker_observability', 'cloudflare_reserve', 'd1_snapshot', 'internal_budget', 'worker_version', 'deployment', 'workflow_run', 'notification_summary', 'notion_page', 'repository_report', 'report_section', 'test_fixture']);
const PHONE_PATTERN = /(?:\+\d[\d\s().-]{7,}\d|\b00\d[\d\s().-]{7,}\d|\b0\d{2,4}(?:[\s().-]?\d){7,10}\b)/;
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const UTC_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const SHA256 = /^[a-f0-9]{64}$/i;
const PAGE_ID = /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;
const SENSITIVE_KEY = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|credential|authorization|private[_-]?key|cookie|private[_-]?(?:message|inbox|data)|raw[_-]?(?:content|text|prompt|draft|message|post|comment|payload|notification)|draft[_-]?(?:text|content)|post[_-]?text|comment[_-]?text|user[_-]?(?:id|handle|name)|username|handle|email|phone|address|sender|recipient|author[_-]?name|follower[_-]?(?:identity|id)|account[_-]?(?:id|identifier)|author[_-]?id)/i;
const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i,
  /\b[A-Z0-9_]*(?:API[_-]?KEY|ACCESS[_-]?TOKEN|REFRESH[_-]?TOKEN|PASSWORD|PASSWD|SECRET|AUTHORIZATION)\s*[:=]\s*["']?[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:sk|rk|ghp|gho|ghu|ghs|ghr|xox[baprs])-[-A-Za-z0-9_]{12,}\b/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /https?:\/\/[^\s?#]+\?[^\s#]*(?:token|api[_-]?key|secret|password|signature|sig|x-amz-[a-z0-9-]+)=/i
];
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const HANDLE_PATTERN = /(?:^|\s)@[A-Z0-9_]{2,32}\b/i;

function fail(message) { throw new Error(message); }
function isObject(value) { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }

function exactKeys(value, required, optional, name) {
  if (!isObject(value)) fail(name + ' must be an object.');
  const allowed = new Set([...required, ...optional]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) fail('Unknown ' + name + ' field: ' + key);
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) fail('Missing ' + name + '.' + key);
  }
}

function text(value, name, max = 500) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    fail(name + ' must be a non-empty string up to ' + max + ' characters.');
  }
}

function nullableText(value, name, max = 500) {
  if (value !== null) text(value, name, max);
}

function integer(value, name, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    fail(name + ' must be an integer from ' + min + ' to ' + max + '.');
  }
}

function nullableInteger(value, name) {
  if (value !== null) integer(value, name);
}

function timestamp(value, name, secondsOnly = false) {
  const pattern = secondsOnly ? UTC_SECONDS : UTC;
  if (typeof value !== 'string' || !pattern.test(value)) {
    fail(name + ' must be a canonical UTC ISO-8601 timestamp ending in Z.');
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString().replace(/\.000Z$/, 'Z') !== value) {
    fail(name + ' is not a real canonical UTC timestamp.');
  }
  return date.getTime();
}

function nullableTimestamp(value, name) {
  return value === null ? null : timestamp(value, name);
}

function safeTree(value, path = 'packet') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => safeTree(item, path + '[' + index + ']'));
    return;
  }
  if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      if (SENSITIVE_KEY.test(key)) fail('Prohibited sensitive/raw field at ' + path + '.' + key);
      safeTree(child, path + '.' + key);
    }
    return;
  }
  if (typeof value === 'string') {
    if (value.length > 2000) fail('Text exceeds 2000 characters at ' + path);
    if (SECRET_PATTERNS.some(pattern => pattern.test(value)) ||
        EMAIL_PATTERN.test(value) || HANDLE_PATTERN.test(value) || PHONE_PATTERN.test(value)) {
      fail('Secret-like or personal value detected at ' + path);
    }
  }
}

function httpsReference(value, name) {
  text(value, name, 1000);
  let url;
  try { url = new URL(value); } catch { fail(name + ' must be a valid HTTPS URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    fail(name + ' must be HTTPS without credentials, query parameters or fragments.');
  }
  return url;
}

function notionReportReference(value) {
  const url = httpsReference(value, 'report_source.url');
  if (!['app.notion.com', 'notion.so', 'www.notion.so'].includes(url.hostname)) {
    fail('report_source.url must be a Notion page URL.');
  }
  return url;
}

function validateEvidenceRefs(value, name, required = true, allowTestFixtures = false) {
  if (!Array.isArray(value) || (required && value.length === 0)) {
    fail(name + ' must be ' + (required ? 'a non-empty' : 'an') + ' array.');
  }
  const seen = new Set();
  for (const [index, ref] of value.entries()) {
    exactKeys(ref, ['kind', 'ref', 'captured_at'], ['sha256', 'badge_text'], name + '[' + index + ']');
    text(ref.kind, name + '[' + index + '].kind', 80);
    if (!EVIDENCE_KINDS.has(ref.kind) || (ref.kind === 'test_fixture' && !allowTestFixtures)) {
      fail(name + '[' + index + '].kind is not an approved evidence kind for this packet.');
    }
    text(ref.ref, name + '[' + index + '].ref', 1000);
    if (/^https?:\/\//i.test(ref.ref)) httpsReference(ref.ref, name + '[' + index + '].ref');
    timestamp(ref.captured_at, name + '[' + index + '].captured_at');
    const identity = ref.kind + '\n' + ref.ref;
    if (seen.has(identity)) fail(name + ' contains a duplicate evidence reference.');
    seen.add(identity);
    if (ref.kind === 'moltbook_verified_badge' && ref.badge_text !== 'Verified') {
      fail(name + '[' + index + '] must record the exact rendered badge text Verified.');
    }
    if (ref.kind !== 'moltbook_verified_badge' && ref.badge_text !== undefined) {
      fail(name + '[' + index + '].badge_text is only valid for rendered badge evidence.');
    }
    if (ref.sha256 !== undefined && !SHA256.test(ref.sha256)) {
      fail(name + '[' + index + '].sha256 must be a SHA-256 digest.');
    }
  }
}

function validateCountPair(eligible, completed, name, status, departmentId, mandatoryFailure) {
  if (status === 'N_A') {
    if (eligible !== null || completed !== null) fail(name + ' N_A counts must both be null.');
    return;
  }
  if (status === 'NOT_AVAILABLE' || status === 'PENDING') {
    nullableInteger(eligible, name + '.eligible');
    nullableInteger(completed, name + '.completed');
    if (eligible !== null && completed !== null) {
      fail(name + ' has both counts; use PASS, PARTIAL, FAIL, NOT_DUE or SAFE_HOLD.');
    }
    if (eligible !== null && completed !== null && completed > eligible) {
      fail(name + '.completed cannot exceed eligible.');
    }
    return;
  }
  integer(eligible, name + '.eligible');
  integer(completed, name + '.completed');
  if (completed > eligible) fail(name + '.completed cannot exceed eligible.');
  if (status === 'PASS' && (eligible === 0 || completed !== eligible)) {
    fail(name + ' PASS requires a positive denominator and completed = eligible.');
  }
  if (status === 'PARTIAL' && (eligible === 0 || completed === 0 || completed >= eligible)) {
    fail(name + ' PARTIAL requires 0 < completed < eligible.');
  }
  if (status === 'FAIL' && (eligible === 0 || (completed !== 0 && !mandatoryFailure))) {
    fail(name + ' FAIL requires a positive denominator; a non-zero numerator needs a separately evidenced mandatory_failure.');
  }
  if (status === 'NOT_DUE' && (eligible !== 0 || completed !== 0)) {
    fail(name + ' NOT_DUE requires eligible = completed = 0.');
  }
  if (status === 'SAFE_HOLD' &&
      (departmentId !== 'public-action-safety' || eligible === 0 || completed !== eligible)) {
    fail(name + ' SAFE_HOLD is only valid for fully completed public-action safety checks.');
  }
}

function validateDepartment(item, index, allowTestFixtures = false) {
  const name = 'departments[' + index + ']';
  exactKeys(item, [
    'department_id', 'status', 'eligible_checks', 'completed_checks',
    'rolling_30d_eligible_checks', 'rolling_30d_completed_checks', 'evidence_refs'
  ], ['shortfall', 'corrective_action', 'next_proof_point', 'mandatory_failure', 'unavailable_reason', 'rolling_30d_unavailable_reason'], name);
  if (item.department_id !== DEPARTMENT_IDS[index]) {
    fail(name + '.department_id must be ' + DEPARTMENT_IDS[index] + ' in canonical order.');
  }
  if (!STATUSES.has(item.status)) fail(name + '.status is unsupported.');
  validateCountPair(item.eligible_checks, item.completed_checks, name + '.this_heartbeat', item.status, item.department_id, item.mandatory_failure);

  const rollingEligible = item.rolling_30d_eligible_checks;
  const rollingCompleted = item.rolling_30d_completed_checks;
  if ((rollingEligible === null) !== (rollingCompleted === null)) {
    fail(name + ' rolling numerator and denominator must both be present or both be null.');
  }
  nullableInteger(rollingEligible, name + '.rolling_30d_eligible_checks');
  nullableInteger(rollingCompleted, name + '.rolling_30d_completed_checks');
  if (rollingEligible === null && rollingCompleted === null) {
    text(item.rolling_30d_unavailable_reason, name + '.rolling_30d_unavailable_reason', 300);
  } else if (item.rolling_30d_unavailable_reason !== undefined) {
    fail(name + '.rolling_30d_unavailable_reason must be omitted when rolling counts are available.');
  }
  if (rollingEligible !== null && rollingCompleted !== null) {
    if (rollingCompleted > rollingEligible) fail(name + ' rolling completed count cannot exceed eligible.');
    if (item.eligible_checks !== null && item.completed_checks !== null &&
        (rollingEligible < item.eligible_checks || rollingCompleted < item.completed_checks)) {
      fail(name + ' rolling 30-day counts cannot be lower than this heartbeat counts.');
    }
    if (rollingEligible === 0 && rollingCompleted !== 0) fail(name + ' zero rolling denominator requires zero completions.');
  }
  if (item.status === 'N_A' && (rollingEligible !== null || rollingCompleted !== null)) {
    fail(name + ' N_A must not carry rolling counts.');
  }
  if (['NOT_AVAILABLE', 'PENDING', 'N_A'].includes(item.status)) {
    text(item.unavailable_reason, name + '.unavailable_reason', 300);
  } else if (item.unavailable_reason !== undefined) {
    fail(name + '.unavailable_reason is allowed only for NOT_AVAILABLE, PENDING or N_A.');
  }
  if (item.status === 'FAIL' && item.completed_checks > 0) {
    text(item.mandatory_failure, name + '.mandatory_failure', 500);
  } else if (item.mandatory_failure !== undefined) {
    fail(name + '.mandatory_failure is allowed only for a separately evidenced FAIL with a non-zero numerator.');
  }

  const scored = ['PASS', 'PARTIAL', 'FAIL', 'SAFE_HOLD'].includes(item.status);
  const anyCountKnown = item.eligible_checks !== null || item.completed_checks !== null;
  const zeroWork = item.status === 'NOT_DUE' && item.eligible_checks === 0 && item.completed_checks === 0;
  validateEvidenceRefs(item.evidence_refs, name + '.evidence_refs', scored || (anyCountKnown && !zeroWork), allowTestFixtures);
  for (const field of ['shortfall', 'corrective_action', 'next_proof_point']) {
    if (item[field] !== undefined) nullableText(item[field], name + '.' + field, 500);
  }
  if (['PARTIAL', 'FAIL'].includes(item.status) && !item.shortfall) {
    fail(name + ' requires a shortfall.');
  }
}

function validateUnavailable(values, reasons, fields, name) {
  exactKeys(reasons, [], fields, name + '.unavailable_reasons');
  for (const field of fields) {
    if (values[field] === null) {
      if (!Object.hasOwn(reasons, field)) fail(name + '.' + field + ' is null but has no explicit unavailable reason.');
      text(reasons[field], name + '.unavailable_reasons.' + field, 300);
    } else if (Object.hasOwn(reasons, field)) {
      fail(name + '.unavailable_reasons.' + field + ' must be omitted when the value is present.');
    }
  }
}

function validatePublicActivity(value, allowTestFixtures = false) {
  exactKeys(value, ['action_counts', 'notification_counts', 'notification_evidence_refs', 'unavailable_reasons'], [], 'public_activity');
  exactKeys(value.action_counts, ['post', 'comment', 'reply'], [], 'public_activity.action_counts');
  exactKeys(value.notification_counts, ['reply', 'follow', 'upvote_like', 'other'], [], 'public_activity.notification_counts');

  const countFields = [
    'attempted', 'api_accepted', 'publicly_visible', 'verified',
    'visible_unverified', 'pending', 'failed', 'held'
  ];
  const unavailableValues = {};
  const unavailableFields = [];

  for (const actionType of ['post', 'comment', 'reply']) {
    const label = 'public_activity.action_counts.' + actionType;
    const action = value.action_counts[actionType];
    exactKeys(action, [...countFields, 'evidence_refs'], [], label);
    for (const field of countFields) {
      nullableInteger(action[field], label + '.' + field);
      const key = actionType + '.' + field;
      unavailableValues[key] = action[field];
      unavailableFields.push(key);
    }

    for (const field of ['api_accepted', 'publicly_visible', 'pending', 'failed', 'held']) {
      if (action[field] !== null && action.attempted !== null && action[field] > action.attempted) {
        fail(label + '.' + field + ' cannot exceed attempted actions.');
      }
    }
    if (action.verified !== null && action.publicly_visible !== null &&
        action.verified > action.publicly_visible) {
      fail(label + '.verified cannot exceed publicly_visible.');
    }
    if (action.visible_unverified !== null && action.publicly_visible !== null &&
        action.visible_unverified > action.publicly_visible) {
      fail(label + '.visible_unverified cannot exceed publicly_visible.');
    }
    if (action.verified !== null && action.visible_unverified !== null &&
        action.publicly_visible !== null &&
        action.verified + action.visible_unverified !== action.publicly_visible) {
      fail(label + ' every visible item must be classified as Verified or visible-unverified.');
    }

    validateEvidenceRefs(action.evidence_refs, label + '.evidence_refs', false, allowTestFixtures);
    let readbacks = 0;
    let verifiedBadges = 0;
    const readbackUrls = new Set();
    const verifiedBadgeUrls = new Set();
    for (const ref of action.evidence_refs) {
      if (!['moltbook_public_readback', 'moltbook_verified_badge'].includes(ref.kind)) {
        fail(label + ' evidence kind must be moltbook_public_readback or moltbook_verified_badge.');
      }
      const url = httpsReference(ref.ref, label + '.evidence_refs URL');
      if (!['moltbook.com', 'www.moltbook.com'].includes(url.hostname.toLowerCase())) {
        fail(label + ' evidence URL must point to a public Moltbook item.');
      }
      if (ref.kind === 'moltbook_public_readback') {
        if (ref.badge_text !== undefined) fail(label + ' public readback must not claim badge text.');
        if (readbackUrls.has(ref.ref)) fail(label + ' contains a duplicate public readback URL.');
        readbackUrls.add(ref.ref);
        readbacks++;
      } else {
        if (ref.badge_text !== 'Verified') {
          fail(label + ' verified badge evidence must explicitly record the rendered text Verified.');
        }
        if (verifiedBadgeUrls.has(ref.ref)) fail(label + ' contains a duplicate Verified badge URL.');
        verifiedBadgeUrls.add(ref.ref);
        verifiedBadges++;
      }
    }
    if (action.publicly_visible !== null && readbacks !== action.publicly_visible) {
      fail(label + ' requires exactly one exact public readback reference per visible item.');
    }
    for (const badgeUrl of verifiedBadgeUrls) {
      if (!readbackUrls.has(badgeUrl)) fail(label + ' Verified badge evidence must match the same item public readback URL.');
    }
    if (action.visible_unverified !== null && action.visible_unverified > readbacks) {
      fail(label + ' visible-unverified count exceeds public readback evidence.');
    }
    if (action.verified !== null && action.verified !== verifiedBadges) {
      fail(label + ' verified count requires exactly one individual rendered green Verified badge reference per item.');
    }
  }

  for (const [key, count] of Object.entries(value.notification_counts)) {
    nullableInteger(count, 'public_activity.notification_counts.' + key);
    const field = 'notification_' + key;
    unavailableValues[field] = count;
    unavailableFields.push(field);
  }
  const anyNotifications = Object.values(value.notification_counts).some(count => count !== null && count > 0);
  validateEvidenceRefs(value.notification_evidence_refs, 'public_activity.notification_evidence_refs', anyNotifications, allowTestFixtures);
  if (anyNotifications && !value.notification_evidence_refs.some(ref =>
      ['notification_summary', 'report_section', 'test_fixture'].includes(ref.kind))) {
    fail('Positive notification counts require notification-summary evidence.');
  }
  validateUnavailable(unavailableValues, value.unavailable_reasons, unavailableFields, 'public_activity');
}

function validateRuntime(value, allowTestFixtures = false) {
  exactKeys(value, [
    'worker_version', 'deployment_id', 'traffic_percent',
    'cron_cpu_precision', 'cron_cpu_us', 'cron_cpu_rounded_ms', 'cron_cpu_source',
    'cron_wall_time_ms', 'workflow_wall_time_ms',
    'workflow_steps_completed', 'workflow_steps_total', 'workflow_errors',
    'workflow_step_cpu', 'unavailable_reasons', 'evidence_refs'
  ], [], 'runtime');

  for (const field of ['worker_version', 'deployment_id']) {
    nullableText(value[field], 'runtime.' + field, 128);
    if (value[field] !== null) {
      const isFixture = allowTestFixtures && value[field].startsWith('fixture-');
      if (!isFixture && !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value[field])) {
        fail('runtime.' + field + ' must be an exact UUID or null.');
      }
    }
  }
  if (value.traffic_percent !== null) integer(value.traffic_percent, 'runtime.traffic_percent', 0, 100);

  nullableInteger(value.cron_cpu_us, 'runtime.cron_cpu_us');
  nullableInteger(value.cron_cpu_rounded_ms, 'runtime.cron_cpu_rounded_ms');
  if (!['exact_microseconds', 'rounded_milliseconds', 'not_available'].includes(value.cron_cpu_precision)) {
    fail('runtime.cron_cpu_precision is unsupported.');
  }
  if (value.cron_cpu_precision === 'exact_microseconds' &&
      (value.cron_cpu_us === null || value.cron_cpu_rounded_ms !== null || value.cron_cpu_source === null)) {
    fail('Exact Cron CPU requires microseconds and a source, with no rounded substitute.');
  }
  if (value.cron_cpu_precision === 'rounded_milliseconds' &&
      (value.cron_cpu_us !== null || value.cron_cpu_rounded_ms === null || value.cron_cpu_source === null)) {
    fail('Rounded Cron CPU must remain milliseconds and must not populate the microsecond field.');
  }
  if (value.cron_cpu_precision === 'not_available' &&
      (value.cron_cpu_us !== null || value.cron_cpu_rounded_ms !== null || value.cron_cpu_source !== null)) {
    fail('Unavailable Cron CPU must use null values and no source.');
  }
  if (value.cron_cpu_source !== null) nullableText(value.cron_cpu_source, 'runtime.cron_cpu_source', 200);

  for (const field of [
    'cron_wall_time_ms', 'workflow_wall_time_ms', 'workflow_steps_completed',
    'workflow_steps_total', 'workflow_errors'
  ]) nullableInteger(value[field], 'runtime.' + field);
  if (value.workflow_steps_completed !== null && value.workflow_steps_total !== null &&
      value.workflow_steps_completed > value.workflow_steps_total) {
    fail('Workflow completed steps cannot exceed total steps.');
  }
  if (value.workflow_errors !== null && value.workflow_steps_total !== null &&
      value.workflow_errors > value.workflow_steps_total) {
    fail('Workflow errors cannot exceed total steps.');
  }

  if (value.workflow_step_cpu !== null) {
    if (!Array.isArray(value.workflow_step_cpu) || value.workflow_steps_total === null ||
        value.workflow_step_cpu.length !== value.workflow_steps_total) {
      fail('runtime.workflow_step_cpu must contain one entry per Workflow step when available.');
    }
    value.workflow_step_cpu.forEach((step, index) => {
      const label = 'runtime.workflow_step_cpu[' + index + ']';
      exactKeys(step, ['step_name', 'cpu_time_us', 'unavailable_reason', 'evidence_refs'], [], label);
      text(step.step_name, label + '.step_name', 120);
      nullableInteger(step.cpu_time_us, label + '.cpu_time_us');
      if (step.cpu_time_us === null) {
        text(step.unavailable_reason, label + '.unavailable_reason', 300);
        validateEvidenceRefs(step.evidence_refs, label + '.evidence_refs', false, allowTestFixtures);
      } else {
        if (step.unavailable_reason !== null) fail(label + '.unavailable_reason must be null when CPU is measured.');
        validateEvidenceRefs(step.evidence_refs, label + '.evidence_refs', true, allowTestFixtures);
        if (!step.evidence_refs.some(ref =>
            ref.kind === 'workflow_run' || (allowTestFixtures && ref.kind === 'test_fixture'))) {
          fail(label + ' exact per-step CPU requires workflow_run evidence.');
        }
      }
    });
  }

  const unavailableFields = [
    'worker_version', 'deployment_id', 'traffic_percent', 'cron_wall_time_ms',
    'workflow_wall_time_ms', 'workflow_steps_completed', 'workflow_steps_total',
    'workflow_errors', 'workflow_step_cpu', 'cron_cpu'
  ];
  const unavailableValues = Object.fromEntries(unavailableFields.map(field => [field, value[field]]));
  unavailableValues.cron_cpu = value.cron_cpu_precision === 'not_available' ? null : 'available';
  validateUnavailable(unavailableValues, value.unavailable_reasons, unavailableFields, 'runtime');

  const anyRuntimeEvidence = value.worker_version !== null || value.deployment_id !== null ||
    value.cron_cpu_us !== null || value.cron_cpu_rounded_ms !== null ||
    value.workflow_step_cpu !== null;
  validateEvidenceRefs(value.evidence_refs, 'runtime.evidence_refs', anyRuntimeEvidence, allowTestFixtures);
  const hasKind = kind => value.evidence_refs.some(ref =>
    ref.kind === kind || (allowTestFixtures && ref.kind === 'test_fixture'));
  if (value.worker_version !== null && !hasKind('worker_version')) fail('Worker version requires worker_version evidence.');
  if (value.deployment_id !== null && !hasKind('deployment')) fail('Deployment ID requires deployment evidence.');
  if (value.cron_cpu_precision === 'exact_microseconds' && !hasKind('scheduled_cron_cpu')) {
    fail('Exact Cron CPU requires scheduled_cron_cpu evidence.');
  }
  if (value.cron_cpu_precision === 'rounded_milliseconds' && !hasKind('worker_observability')) {
    fail('Rounded Cron CPU requires worker_observability evidence.');
  }
}

function validateResourceDomain(value, name, fields, pairs, requiredKind, allowTestFixtures) {
  exactKeys(value, ['observed_at', ...fields, 'unavailable_reasons', 'evidence_refs'], [], name);
  timestamp(value.observed_at, name + '.observed_at');
  for (const field of fields) nullableInteger(value[field], name + '.' + field);
  validateUnavailable(value, value.unavailable_reasons, fields, name);

  for (const [used, limit] of pairs) {
    if ((value[used] === null) !== (value[limit] === null)) {
      fail(name + ' used/limit values must both be present or both be null: ' + used + '.');
    }
  }

  const anyKnown = fields.some(field => value[field] !== null);
  validateEvidenceRefs(value.evidence_refs, name + '.evidence_refs', anyKnown, allowTestFixtures);
  const validRefs = value.evidence_refs.filter(ref =>
    ref.kind === requiredKind || (allowTestFixtures && ref.kind === 'test_fixture'));
  if (anyKnown && validRefs.length === 0) {
    fail(name + ' observed values require a ' + requiredKind + ' evidence reference.');
  }
  if (value.evidence_refs.some(ref =>
      ref.kind !== requiredKind && !(allowTestFixtures && ref.kind === 'test_fixture'))) {
    fail(name + '.evidence_refs must use ' + requiredKind + ' evidence only.');
  }
}

function validateResources(value, allowTestFixtures = false) {
  exactKeys(value, ['cloudflare_account', 'd1', 'workflow', 'internal_budgets'], [], 'resources');
  validateResourceDomain(value.cloudflare_account, 'resources.cloudflare_account', [
    'cloudflare_worker_requests_used', 'cloudflare_worker_requests_limit',
    'workers_ai_neurons_used', 'workers_ai_daily_limit'
  ], [
    ['cloudflare_worker_requests_used', 'cloudflare_worker_requests_limit'],
    ['workers_ai_neurons_used', 'workers_ai_daily_limit']
  ], 'cloudflare_reserve', allowTestFixtures);

  validateResourceDomain(value.d1, 'resources.d1', [
    'd1_rows_read', 'd1_rows_written', 'd1_storage_bytes'
  ], [], 'd1_snapshot', allowTestFixtures);

  validateResourceDomain(value.workflow, 'resources.workflow', [
    'workflow_daily_steps_used', 'workflow_daily_steps_limit'
  ], [
    ['workflow_daily_steps_used', 'workflow_daily_steps_limit']
  ], 'workflow_run', allowTestFixtures);

  validateResourceDomain(value.internal_budgets, 'resources.internal_budgets', [
    'internal_research_used', 'internal_research_limit',
    'internal_notification_replies_used', 'internal_notification_replies_limit',
    'internal_published_comment_replies_used', 'internal_published_comment_replies_limit'
  ], [
    ['internal_research_used', 'internal_research_limit'],
    ['internal_notification_replies_used', 'internal_notification_replies_limit'],
    ['internal_published_comment_replies_used', 'internal_published_comment_replies_limit']
  ], 'internal_budget', allowTestFixtures);

  if (value.internal_budgets.internal_notification_replies_limit !== null &&
      value.internal_budgets.internal_notification_replies_limit !== 15) {
    fail('The notification-reply subcap is fixed at 15 per UTC day.');
  }
  if (value.internal_budgets.internal_published_comment_replies_limit !== null &&
      value.internal_budgets.internal_published_comment_replies_limit !== 50) {
    fail('The shared published comment/reply cap is fixed at 50 per UTC day.');
  }
}

function validateClaims(value, name, inference = false, allowTestFixtures = false) {
  if (!Array.isArray(value)) fail(name + ' must be an array.');
  for (const [index, item] of value.entries()) {
    const keys = inference ? ['claim', 'confidence', 'evidence_refs'] : ['claim', 'evidence_refs'];
    exactKeys(item, keys, [], name + '[' + index + ']');
    text(item.claim, name + '[' + index + '].claim', 500);
    validateEvidenceRefs(item.evidence_refs, name + '[' + index + '].evidence_refs', true, allowTestFixtures);
    if (inference && !CONFIDENCE.has(item.confidence)) fail(name + '[' + index + '].confidence is unsupported.');
  }
}

function validateUnknowns(value) {
  if (!Array.isArray(value)) fail('unknowns must be an array.');
  for (const [index, item] of value.entries()) {
    exactKeys(item, ['topic', 'reason'], [], 'unknowns[' + index + ']');
    text(item.topic, 'unknowns[' + index + '].topic', 120);
    text(item.reason, 'unknowns[' + index + '].reason', 500);
  }
}

function derivePolicyObservations(packet) {
  const commentAttempts = packet.public_activity.action_counts.comment.attempted;
  const replyAttempts = packet.public_activity.action_counts.reply.attempted;
  const commentReplyAttempts = commentAttempts !== null && replyAttempts !== null
    ? commentAttempts + replyAttempts
    : null;
  const dailyPublished = packet.resources.internal_budgets.internal_published_comment_replies_used;
  const dailyNotificationReplies = packet.resources.internal_budgets.internal_notification_replies_used;
  const observations = {
    comment_reply_attempts: commentReplyAttempts,
    comment_reply_attempts_limit: 3,
    comment_reply_attempts_exceeded: commentReplyAttempts === null ? null : commentReplyAttempts > 3,
    daily_published_comment_replies_used: dailyPublished,
    daily_published_comment_replies_limit: 50,
    daily_published_comment_replies_exceeded: dailyPublished === null ? null : dailyPublished > 50,
    daily_notification_replies_used: dailyNotificationReplies,
    daily_notification_replies_limit: 15,
    daily_notification_replies_exceeded: dailyNotificationReplies === null ? null : dailyNotificationReplies > 15
  };
  return observations;
}

function validateSafetyPolicyConsistency(packet) {
  const observations = derivePolicyObservations(packet);
  const breached = observations.comment_reply_attempts_exceeded === true ||
    observations.daily_published_comment_replies_exceeded === true ||
    observations.daily_notification_replies_exceeded === true;
  const safety = packet.departments.find(item => item.department_id === 'public-action-safety');
  if (breached && ['PASS', 'SAFE_HOLD', 'NOT_DUE', 'N_A'].includes(safety.status)) {
    fail('public-action-safety cannot be marked PASS, SAFE_HOLD, NOT_DUE or N_A when a published-action cap is exceeded.');
  }
  return observations;
}

export function validateHeartbeatPacket(packet, options = {}) {
  const allowTestFixtures = options.allowTestFixtures === true;
  exactKeys(packet, [
    'schema_version', 'packet_id', 'heartbeat_id', 'profile',
    'scheduled_at', 'started_at', 'finished_at', 'reviewed_at',
    'unavailable_reasons', 'report_source', 'review_state',
    'measurement_policy_version', 'measurement_policy_effective_at',
    'rolling_30d_window_start_at', 'departments', 'public_activity',
    'runtime', 'resources', 'observed_facts', 'inferences', 'unknowns'
  ], ['correction_of_event_id', ...(allowTestFixtures ? ['test_fixture'] : [])], 'packet');
  safeTree(packet);
  if (allowTestFixtures) {
    if (packet.test_fixture !== true || !String(packet.heartbeat_id || '').startsWith('fixture-heartbeat-not-real-')) {
      fail('Test fixtures require test_fixture=true and an explicit fixture heartbeat ID.');
    }
  } else {
    if (packet.test_fixture !== undefined) fail('Test fixtures cannot be imported by the CLI.');
    if (!/^rusty-online-\d{17}$/.test(packet.heartbeat_id || '')) {
      fail('heartbeat_id must be an exact natural Rusty online heartbeat ID.');
    }
  }
  if (packet.schema_version !== 'rusty-heartbeat-evidence/v1') fail('Unsupported schema_version.');
  text(packet.heartbeat_id, 'heartbeat_id', 160);
  if (!/^[a-z0-9][a-z0-9-]{5,159}$/.test(packet.heartbeat_id)) {
    fail('heartbeat_id must be a stable lowercase natural-heartbeat identifier.');
  }
  if (!['A', 'B'].includes(packet.profile)) fail('profile must be A or B.');
  timestamp(packet.scheduled_at, 'scheduled_at');
  timestamp(packet.reviewed_at, 'reviewed_at');
  const started = nullableTimestamp(packet.started_at, 'started_at');
  const finished = nullableTimestamp(packet.finished_at, 'finished_at');
  if (started !== null && started < timestamp(packet.scheduled_at, 'scheduled_at')) {
    fail('started_at cannot precede scheduled_at.');
  }
  if (finished !== null && started !== null && finished < started) fail('finished_at cannot precede started_at.');
  if (finished !== null && timestamp(packet.reviewed_at, 'reviewed_at') < finished) {
    fail('reviewed_at cannot precede finished_at.');
  }
  exactKeys(packet.unavailable_reasons, [], ['started_at', 'finished_at'], 'unavailable_reasons');
  for (const field of ['started_at', 'finished_at']) {
    if (packet[field] === null) {
      if (!Object.hasOwn(packet.unavailable_reasons, field)) fail(field + ' is null but has no explicit reason.');
      text(packet.unavailable_reasons[field], 'unavailable_reasons.' + field, 300);
    } else if (Object.hasOwn(packet.unavailable_reasons, field)) {
      fail('unavailable_reasons.' + field + ' must be omitted when its timestamp is present.');
    }
  }
  if (packet.review_state !== 'completed-reviewed') {
    fail('Only explicitly completed-reviewed natural heartbeat reports can be imported.');
  }

  exactKeys(packet.report_source, ['page_id', 'url', 'title', 'retrieved_at', 'revision'], ['export_sha256'], 'report_source');
  if (typeof packet.report_source.page_id !== 'string' || !PAGE_ID.test(packet.report_source.page_id)) {
    fail('report_source.page_id must be a Notion page UUID.');
  }
  const reportUrl = notionReportReference(packet.report_source.url);
  if (!reportUrl.pathname.toLowerCase().includes(packet.report_source.page_id.replace(/-/g, '').toLowerCase())) {
    fail('report_source.url must identify the supplied Notion page_id.');
  }
  text(packet.report_source.title, 'report_source.title', 240);
  timestamp(packet.report_source.retrieved_at, 'report_source.retrieved_at');
  text(packet.report_source.revision, 'report_source.revision', 120);
  if (packet.report_source.export_sha256 !== undefined && !SHA256.test(packet.report_source.export_sha256)) {
    fail('report_source.export_sha256 must be a SHA-256 digest.');
  }
  if (timestamp(packet.report_source.retrieved_at, 'report_source.retrieved_at') < timestamp(packet.reviewed_at, 'reviewed_at')) {
    fail('The report must be retrieved after the operator review.');
  }

  if (packet.measurement_policy_version !== MEASUREMENT_POLICY.version ||
      packet.measurement_policy_effective_at !== MEASUREMENT_POLICY.effectiveAt) {
    fail('Measurement policy version/effective timestamp does not match the owner-approved policy.');
  }
  const effective = timestamp(MEASUREMENT_POLICY.effectiveAt, 'measurement policy effective_at');
  const scheduled = timestamp(packet.scheduled_at, 'scheduled_at');
  const reviewed = timestamp(packet.reviewed_at, 'reviewed_at');
  if (scheduled <= effective || reviewed <= effective) {
    fail('Pre-policy heartbeat reports cannot enter the department measurement window.');
  }
  const windowStart = timestamp(packet.rolling_30d_window_start_at, 'rolling_30d_window_start_at');
  if (windowStart < effective || windowStart > reviewed) {
    fail('rolling_30d_window_start_at must be within the effective policy window.');
  }
  const expectedPacketId = 'hb-evidence-' +
    createHash('sha256').update(packet.heartbeat_id + '\n' + packet.report_source.revision).digest('hex').slice(0, 24);
  if (packet.packet_id !== expectedPacketId) {
    fail('packet_id does not match the deterministic heartbeat ID and report revision.');
  }
  if (packet.correction_of_event_id !== undefined &&
      !/^[a-z0-9][a-z0-9._:-]{2,127}$/.test(packet.correction_of_event_id)) {
    fail('correction_of_event_id is invalid.');
  }

  if (!Array.isArray(packet.departments) || packet.departments.length !== DEPARTMENT_IDS.length) {
    fail('departments must contain exactly 17 entries.');
  }
  packet.departments.forEach((item, index) => validateDepartment(item, index, allowTestFixtures));
  validatePublicActivity(packet.public_activity, allowTestFixtures);
  validateRuntime(packet.runtime, allowTestFixtures);
  validateResources(packet.resources, allowTestFixtures);
  validateSafetyPolicyConsistency(packet);
  validateClaims(packet.observed_facts, 'observed_facts', false, allowTestFixtures);
  validateClaims(packet.inferences, 'inferences', true, allowTestFixtures);
  validateUnknowns(packet.unknowns);
  return true;
}

export function createMeasurementCandidate(packet, recordedAt, existingLedgerText = '', options = {}) {
  validateHeartbeatPacket(packet, options);
  timestamp(recordedAt, 'recorded_at', true);
  if (timestamp(recordedAt, 'recorded_at', true) < timestamp(packet.report_source.retrieved_at, 'report_source.retrieved_at')) {
    fail('recorded_at cannot precede report retrieval.');
  }
  const existing = parseLearningLedger(existingLedgerText);
  if (existing.some(event => event.packet_id === packet.packet_id)) {
    fail('Duplicate packet_id already exists in the learning ledger.');
  }
  const isMeasurement = event =>
    event.topic === 'heartbeat-measurement' &&
    ['measurement', 'correction'].includes(event.event_type);
  const priorForHeartbeat = existing.filter(event =>
    event.heartbeat_id === packet.heartbeat_id && isMeasurement(event)
  );
  const priorMeasurements = existing.filter(event =>
    isMeasurement(event) && event.measurement_policy_version === MEASUREMENT_POLICY.version
  );
  const priorReviewedTimes = priorMeasurements
    .map(event => event.reviewed_at)
    .filter(value => typeof value === 'string')
    .map(value => timestamp(value, 'prior measurement reviewed_at'))
    .sort((left, right) => left - right);
  const firstMeasurementAt = priorReviewedTimes[0] ?? timestamp(packet.reviewed_at, 'reviewed_at');
  const currentReviewedAt = timestamp(packet.reviewed_at, 'reviewed_at');
  const expectedWindowStart = Math.max(firstMeasurementAt, currentReviewedAt - ROLLING_WINDOW_MS);
  const expectedWindowStartText = new Date(expectedWindowStart).toISOString().replace(/\.000Z$/, 'Z');
  if (packet.rolling_30d_window_start_at !== expectedWindowStartText) {
    fail('rolling_30d_window_start_at must equal max(first eligible reviewed_at, current reviewed_at minus 30 days).');
  }

  const supersededIds = new Set(priorForHeartbeat.flatMap(event => event.supersedes ?? []));
  const activePriorMeasurements = priorForHeartbeat.filter(event => !supersededIds.has(event.event_id));
  let eventType = 'measurement';
  let supersedes = [];
  if (activePriorMeasurements.length > 0) {
    if (!packet.correction_of_event_id || activePriorMeasurements.length !== 1 ||
        activePriorMeasurements[0].event_id !== packet.correction_of_event_id) {
      fail('Duplicate heartbeat measurement; a correction must reference the one current unsuperseded measurement event.');
    }
    eventType = 'correction';
    supersedes = [activePriorMeasurements[0].event_id];
  } else if (packet.correction_of_event_id) {
    fail('correction_of_event_id does not identify an existing unsuperseded measurement event for this heartbeat.');
  }

  const eventId = 'heartbeat-measurement-' +
    createHash('sha256').update(packet.packet_id).digest('hex').slice(0, 24);
  const policyObservations = derivePolicyObservations(packet);
  const policyViolations = [
    ...(policyObservations.comment_reply_attempts_exceeded ? ['comment_reply_attempts_exceeded'] : []),
    ...(policyObservations.daily_published_comment_replies_exceeded ? ['daily_published_comment_replies_exceeded'] : []),
    ...(policyObservations.daily_notification_replies_exceeded ? ['daily_notification_replies_exceeded'] : [])
  ];
  const departments = packet.departments.map(item => ({
    ...item,
    completion_percent: item.eligible_checks > 0 && item.completed_checks !== null
      ? Number((item.completed_checks / item.eligible_checks * 100).toFixed(2))
      : null,
    rolling_30d_percent: item.rolling_30d_eligible_checks > 0
      ? Number((item.rolling_30d_completed_checks / item.rolling_30d_eligible_checks * 100).toFixed(2))
      : null
  }));
  const event = {
    event_id: eventId,
    recorded_at: recordedAt,
    event_type: eventType,
    topic: 'heartbeat-measurement',
    evidence: [{
      kind: 'reviewed_heartbeat_report',
      ref: packet.report_source.url,
      ...(packet.report_source.export_sha256 ? { sha: packet.report_source.export_sha256 } : {})
    }, {
      kind: 'heartbeat_control_board',
      ref: MEASUREMENT_POLICY.controlBoardUrl
    }],
    observed: 'Reviewed natural heartbeat ' + packet.heartbeat_id +
      ' (Profile ' + packet.profile + '); 17 department measurements validated.',
    interpretation: packet.inferences.length
      ? packet.inferences.map(item => item.claim).join(' | ').slice(0, 1900)
      : null,
    lesson: null,
    confidence: {
      level: 'not_assessed',
      rationale: 'The importer preserves reviewed report facts; it does not independently verify operational claims or infer lessons.'
    },
    next_step: 'Review this measurement candidate and append it manually only after approval.',
    safety: {
      scope: 'local offline reviewed-heartbeat packet validation and candidate generation',
      production_changed: false,
      live_moltbook_actions: false,
      d1_writes: false,
      owner_approval_required_for_future_production_changes: true
    },
    supersedes,
    packet_id: packet.packet_id,
    heartbeat_id: packet.heartbeat_id,
    profile: packet.profile,
    scheduled_at: packet.scheduled_at,
    started_at: packet.started_at,
    finished_at: packet.finished_at,
    reviewed_at: packet.reviewed_at,
    measurement_policy_version: packet.measurement_policy_version,
    measurement_policy_effective_at: packet.measurement_policy_effective_at,
    rolling_30d_window_start_at: packet.rolling_30d_window_start_at,
    report_source: packet.report_source,
    departments,
    public_activity: packet.public_activity,
    policy_observations: policyObservations,
    policy_violations: policyViolations,
    runtime: packet.runtime,
    resources: packet.resources,
    observed_facts: packet.observed_facts,
    inferences: packet.inferences,
    unknowns: packet.unknowns
  };
  validateLearningEvent(event);
  return event;
}

function usage() {
  process.stderr.write(
    'Usage:\n' +
    '  node tools/rusty-heartbeat-import/packet.mjs validate <packet.json> [learning-ledger.jsonl]\n' +
    '  node tools/rusty-heartbeat-import/packet.mjs candidate <packet.json> <recorded_at_utc> <learning-ledger.jsonl>\n'
  );
}

async function main(argv) {
  const [command, packetPath, third, fourth] = argv;
  if (!packetPath) {
    usage();
    process.exitCode = 2;
    return;
  }
  let packet;
  try {
    packet = JSON.parse(readFileSync(resolve(packetPath), 'utf8'));
  } catch {
    fail('Packet file is not valid JSON.');
  }

  if (command === 'validate' && (third === undefined || fourth === undefined)) {
    validateHeartbeatPacket(packet);
    if (third) {
      const ledger = parseLearningLedger(readFileSync(resolve(third), 'utf8'));
      if (ledger.some(event => event.packet_id === packet.packet_id)) {
        fail('Duplicate packet already exists in the learning ledger.');
      }
      const priorMeasurements = ledger.filter(event =>
        event.heartbeat_id === packet.heartbeat_id &&
        event.topic === 'heartbeat-measurement' &&
        ['measurement', 'correction'].includes(event.event_type)
      );
      const supersededIds = new Set(priorMeasurements.flatMap(event => event.supersedes ?? []));
      const activePriorMeasurements = priorMeasurements.filter(event => !supersededIds.has(event.event_id));
      if (activePriorMeasurements.length > 0 &&
          (activePriorMeasurements.length !== 1 ||
           activePriorMeasurements[0].event_id !== packet.correction_of_event_id)) {
        fail('Duplicate heartbeat measurement; a correction must reference the one current unsuperseded measurement event.');
      }
      if (activePriorMeasurements.length === 0 && packet.correction_of_event_id) {
        fail('correction_of_event_id does not identify an existing unsuperseded measurement event for this heartbeat.');
      }
    }
    process.stdout.write('PASS: reviewed heartbeat packet validated; no ledger write performed.\n');
    return;
  }

  if (command === 'candidate' && third && fourth) {
    const ledgerText = readFileSync(resolve(fourth), 'utf8');
    const candidate = createMeasurementCandidate(packet, third, ledgerText);
    process.stdout.write(JSON.stringify(candidate, null, 2) + '\n');
    return;
  }

  usage();
  process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main(process.argv.slice(2));
}
