#!/usr/bin/env node
import {
  closeSync, existsSync, fsyncSync, mkdirSync, openSync,
  readFileSync, unlinkSync, writeSync
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const EVENT_TYPES = new Set([
  'ledger_initialized', 'observation', 'lesson', 'hypothesis', 'research',
  'proposal', 'test_result', 'release_result', 'measurement', 'correction'
]);
const CONFIDENCE_LEVELS = new Set(['high', 'medium', 'low', 'not_assessed']);
const ID_PATTERN = /^[a-z0-9][a-z0-9._:-]{2,127}$/;
// Preserve the exact original append-only initialization marker; all new IDs remain lowercase.
const LEGACY_INITIALIZATION_EVENT_ID = 'rusty-learning-ledger-init-20261226T020651Z';
const UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const FORBIDDEN_KEYS = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|credential|authorization|private[_-]?key|private[_-]?data|private[_-]?message|raw[_-]?(?:content|text|prompt|draft|message|post|comment)|draft[_-]?(?:text|content)|post[_-]?text|comment[_-]?text|user[_-]?(?:id|handle|name)|username|handle|email|phone|address)/i;
const SECRET_VALUE_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+\/-]{12,}/i,
  /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization)\s*[:=]\s*["']?[A-Za-z0-9._~+\/-]{12,}/i,
  /\b(?:sk|rk|ghp|gho|ghu|ghs|ghr|xox[baprs])-[-A-Za-z0-9_]{12,}\b/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /https?:\/\/[^\s?#]+\?[^\s#]*(?:token|api[_-]?key|secret|password)=/i
];

function fail(message) {
  throw new Error(message);
}

function assertSafeTree(value, path = 'event') {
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
    if (value.length > 2000) fail('Text field exceeds the 2000-character safety limit at ' + path);
    if (SECRET_VALUE_PATTERNS.some(pattern => pattern.test(value))) {
      fail('Secret-like value detected at ' + path);
    }
  }
}

function validUtcTimestamp(value) {
  if (typeof value !== 'string' || !UTC_PATTERN.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().replace('.000Z', 'Z') === value;
}

export function validateLearningEvent(event, options = {}) {
  const { allowInitialization = false } = options;
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    fail('Each ledger event must be a JSON object.');
  }
  assertSafeTree(event);

  const required = [
    'event_id', 'recorded_at', 'event_type', 'topic', 'evidence',
    'observed', 'interpretation', 'lesson', 'confidence', 'next_step',
    'safety', 'supersedes'
  ];
  for (const field of required) {
    if (!Object.hasOwn(event, field)) fail('Missing required field: ' + field);
  }
  const validEventId = typeof event.event_id === 'string' && (
    ID_PATTERN.test(event.event_id) ||
    (allowInitialization && event.event_type === 'ledger_initialized' &&
      event.event_id === LEGACY_INITIALIZATION_EVENT_ID)
  );
  if (!validEventId) {
    fail('event_id must be a stable lowercase identifier (3–128 characters), except for the exact original initialization marker.');
  }
  if (!validUtcTimestamp(event.recorded_at)) {
    fail('recorded_at must be a valid UTC ISO-8601 timestamp ending in Z.');
  }
  if (!EVENT_TYPES.has(event.event_type)) fail('Unsupported event_type: ' + event.event_type);
  if (event.event_type === 'ledger_initialized' && !allowInitialization) {
    fail('ledger_initialized is reserved for the initial setup marker.');
  }
  if (typeof event.topic !== 'string' || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(event.topic)) {
    fail('topic must be a short lowercase kebab-case label.');
  }
  if (!Array.isArray(event.evidence) || event.evidence.length < 1) {
    fail('evidence must contain at least one source reference.');
  }
  for (const [index, item] of event.evidence.entries()) {
    if (!item || typeof item !== 'object' || Array.isArray(item) ||
        typeof item.kind !== 'string' || !item.kind.trim() ||
        typeof item.ref !== 'string' || !item.ref.trim()) {
      fail('evidence[' + index + '] must include non-empty kind and ref fields.');
    }
    if (item.sha !== undefined && !/^[a-f0-9]{40,64}$/i.test(item.sha)) {
      fail('evidence[' + index + '].sha must be a 40–64 character hexadecimal digest when supplied.');
    }
  }
  for (const field of ['observed', 'interpretation', 'lesson']) {
    if (event[field] !== null && (typeof event[field] !== 'string' || !event[field].trim())) {
      fail(field + ' must be a non-empty string or null.');
    }
  }
  if (!event.confidence || typeof event.confidence !== 'object' ||
      !CONFIDENCE_LEVELS.has(event.confidence.level) ||
      typeof event.confidence.rationale !== 'string' || !event.confidence.rationale.trim()) {
    fail('confidence must include an approved level and a rationale.');
  }
  if (typeof event.next_step !== 'string' || !event.next_step.trim()) {
    fail('next_step must be a non-empty string.');
  }
  if (!event.safety || typeof event.safety !== 'object' ||
      typeof event.safety.scope !== 'string' || !event.safety.scope.trim() ||
      typeof event.safety.production_changed !== 'boolean' ||
      typeof event.safety.live_moltbook_actions !== 'boolean' ||
      typeof event.safety.d1_writes !== 'boolean' ||
      typeof event.safety.owner_approval_required_for_future_production_changes !== 'boolean') {
    fail('safety must explicitly describe scope and production/action/write boundaries.');
  }
  if (!Array.isArray(event.supersedes) ||
      event.supersedes.some(id => typeof id !== 'string' || !ID_PATTERN.test(id)) ||
      new Set(event.supersedes).size !== event.supersedes.length) {
    fail('supersedes must be an array of unique valid event IDs.');
  }
  if (event.event_type === 'correction' && event.supersedes.length === 0) {
    fail('correction events must identify at least one superseded event ID.');
  }
  return true;
}

export function parseLearningLedger(text) {
  if (typeof text !== 'string') fail('Ledger content must be text.');
  if (text.length === 0) return [];
  if (!text.endsWith('\n')) {
    fail('Ledger must end with a newline; refusing ambiguous partial final record.');
  }
  const lines = text.slice(0, -1).split('\n');
  const seen = new Set();
  return lines.map((line, index) => {
    if (!line.trim()) fail('Blank JSONL record at line ' + (index + 1) + '.');
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      fail('Malformed JSON at line ' + (index + 1) + '.');
    }
    validateLearningEvent(event, { allowInitialization: index === 0 });
    if (seen.has(event.event_id)) {
      fail('Duplicate event_id at line ' + (index + 1) + ': ' + event.event_id);
    }
    seen.add(event.event_id);
    return event;
  });
}

export function appendLearningEvent(filePath, event) {
  const target = resolve(filePath);
  const lockPath = target + '.lock';
  mkdirSync(dirname(target), { recursive: true });
  let lockFd;
  let lockAcquired = false;
  try {
    try {
      lockFd = openSync(lockPath, 'wx', 0o600);
      lockAcquired = true;
    } catch (error) {
      if (error?.code === 'EEXIST') {
        fail('Ledger is locked by another writer; inspect the lock before retrying.');
      }
      throw error;
    }
    const current = existsSync(target) ? readFileSync(target, 'utf8') : '';
    const events = parseLearningLedger(current);
    validateLearningEvent(event);
    if (events.some(item => item.event_id === event.event_id)) {
      fail('Duplicate event_id: ' + event.event_id);
    }
    const line = Buffer.from(JSON.stringify(event) + '\n', 'utf8');
    const fd = openSync(target, 'a', 0o600);
    try {
      let offset = 0;
      while (offset < line.length) {
        const written = writeSync(fd, line, offset, line.length - offset, null);
        if (written <= 0) fail('Append stopped before the full event was written.');
        offset += written;
      }
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    return { path: target, appendedEventId: event.event_id, totalEvents: events.length + 1 };
  } finally {
    if (lockFd !== undefined) closeSync(lockFd);
    if (lockAcquired && existsSync(lockPath)) unlinkSync(lockPath);
  }
}

function usage() {
  process.stderr.write(
    'Usage:\n' +
    '  node tools/rusty-learning-ledger/ledger.mjs validate <ledger.jsonl>\n' +
    '  node tools/rusty-learning-ledger/ledger.mjs append <ledger.jsonl> <event.json>\n'
  );
}

async function main(argv) {
  const [command, ledgerPath, eventPath] = argv;
  if (command === 'validate' && ledgerPath && !eventPath) {
    const events = parseLearningLedger(readFileSync(resolve(ledgerPath), 'utf8'));
    process.stdout.write('PASS: ' + events.length + ' learning-ledger event(s) validated.\n');
    return;
  }
  if (command === 'append' && ledgerPath && eventPath) {
    const event = JSON.parse(readFileSync(resolve(eventPath), 'utf8'));
    const result = appendLearningEvent(ledgerPath, event);
    process.stdout.write(
      'PASS: appended ' + result.appendedEventId +
      '; ledger now contains ' + result.totalEvents + ' event(s).\n'
    );
    return;
  }
  usage();
  process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main(process.argv.slice(2));
}
