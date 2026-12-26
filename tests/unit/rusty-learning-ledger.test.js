import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  appendLearningEvent,
  parseLearningLedger,
  validateLearningEvent
} from '../../tools/rusty-learning-ledger/ledger.mjs';

const initEvent = {
  event_id: 'test-ledger-init-20261226',
  recorded_at: '2026-12-26T02:00:00Z',
  event_type: 'ledger_initialized',
  topic: 'development-brain',
  evidence: [{ kind: 'test_fixture', ref: 'fixture:initial', sha: 'a'.repeat(40) }],
  observed: 'Test fixture only.',
  interpretation: null,
  lesson: null,
  confidence: { level: 'high', rationale: 'Fixture created directly by this test.' },
  next_step: 'Run the fixture tests.',
  safety: {
    scope: 'offline fixture',
    production_changed: false,
    live_moltbook_actions: false,
    d1_writes: false,
    owner_approval_required_for_future_production_changes: true
  },
  supersedes: []
};

function event(overrides = {}) {
  return {
    ...initEvent,
    event_id: 'lesson-test-default',
    recorded_at: '2026-12-26T02:01:00Z',
    event_type: 'lesson',
    observed: 'A fixture demonstrates a completed validation.',
    interpretation: 'The helper correctly validated the fixture.',
    lesson: 'Validate evidence before accepting a ledger event.',
    ...overrides
  };
}

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'rusty-learning-ledger-'));
  return {
    directory,
    ledger: join(directory, 'learning-ledger.jsonl'),
    cleanup: () => rmSync(directory, { recursive: true, force: true })
  };
}

test('accepts the documented initialization record shape', () => {
  assert.equal(validateLearningEvent(initEvent, { allowInitialization: true }), true);
});

test('parses valid JSONL and preserves event order', () => {
  const next = event({ event_id: 'lesson-first' });
  const parsed = parseLearningLedger(JSON.stringify(initEvent) + '\n' + JSON.stringify(next) + '\n');
  assert.deepEqual(parsed.map(item => item.event_id), [initEvent.event_id, 'lesson-first']);
});

test('validates the committed learning ledger without modifying it', () => {
  const path = resolve('learning-ledger/2026-12.jsonl');
  const before = readFileSync(path, 'utf8');
  const parsed = parseLearningLedger(before);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].event_type, 'ledger_initialized');
  assert.equal(readFileSync(path, 'utf8'), before);
});

test('rejects malformed JSON and blank records', () => {
  assert.throws(() => parseLearningLedger('{bad json}\n'), /Malformed JSON at line 1/);
  assert.throws(() => parseLearningLedger(JSON.stringify(initEvent) + '\n\n'), /Blank JSONL record/);
});

test('rejects a missing final newline rather than accepting a partial append', () => {
  assert.throws(() => parseLearningLedger(JSON.stringify(initEvent)), /must end with a newline/);
});

test('rejects non-object JSON records', () => {
  assert.throws(() => parseLearningLedger('null\n'), /Each ledger event must be a JSON object/);
  assert.throws(() => parseLearningLedger('[]\n'), /Each ledger event must be a JSON object/);
});

test('rejects duplicate event IDs already in the ledger', () => {
  assert.throws(
    () => parseLearningLedger(JSON.stringify(initEvent) + '\n' + JSON.stringify(initEvent) + '\n'),
    /Duplicate event_id/
  );
});

test('rejects invalid UTC timestamps, impossible dates and unstable IDs', () => {
  assert.throws(() => validateLearningEvent(event({ recorded_at: '2026-12-26 02:01:00' })), /valid UTC ISO-8601/);
  assert.throws(() => validateLearningEvent(event({ recorded_at: '2026-02-30T02:01:00Z' })), /valid UTC ISO-8601/);
  assert.throws(() => validateLearningEvent(event({ event_id: 'UPPER CASE ID' })), /stable lowercase identifier/);
});

test('rejects unsupported event types and invalid confidence', () => {
  assert.throws(() => validateLearningEvent(event({ event_type: 'heartbeat' })), /Unsupported event_type/);
  assert.throws(() => validateLearningEvent(event({ confidence: { level: 'certain', rationale: 'No.' } })), /confidence must/);
});

test('rejects missing evidence and malformed evidence digests', () => {
  assert.throws(() => validateLearningEvent(event({ evidence: [] })), /evidence must contain/);
  assert.throws(
    () => validateLearningEvent(event({ evidence: [{ kind: 'commit', ref: 'main', sha: 'not-a-sha' }] })),
    /hexadecimal digest/
  );
});

test('rejects sensitive field names and raw-content fields', () => {
  assert.throws(() => validateLearningEvent(event({ api_key: 'never-store-this' })), /Prohibited sensitive\/raw field/);
  assert.throws(() => validateLearningEvent(event({ raw_comment_text: 'private content' })), /Prohibited sensitive\/raw field/);
  assert.throws(() => validateLearningEvent(event({ user_handle: 'someone' })), /Prohibited sensitive\/raw field/);
  assert.throws(() => validateLearningEvent(event({ email: 'person@example.com' })), /Prohibited sensitive\/raw field/);
});

test('rejects bearer tokens, secret assignments and token-like values', () => {
  assert.throws(
    () => validateLearningEvent(event({ observed: 'Bearer abcdefghijklmnopqrstuvwxyz123456' })),
    /Secret-like value detected/
  );
  assert.throws(
    () => validateLearningEvent(event({ observed: 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456' })),
    /Secret-like value detected/
  );
});

test('rejects overlong text values', () => {
  assert.throws(() => validateLearningEvent(event({ lesson: 'x'.repeat(2001) })), /2000-character safety limit/);
});

test('requires correction events to identify superseded records', () => {
  assert.throws(() => validateLearningEvent(event({ event_type: 'correction' })), /must identify at least one superseded/);
  assert.equal(validateLearningEvent(event({
    event_type: 'correction',
    supersedes: ['lesson-original']
  })), true);
});

test('rejects duplicate IDs in correction references', () => {
  assert.throws(
    () => validateLearningEvent(event({
      event_type: 'correction',
      supersedes: ['lesson-original', 'lesson-original']
    })),
    /unique valid event IDs/
  );
});

test('appends a valid event to a local fixture and reads it back', () => {
  const temp = fixture();
  try {
    writeFileSync(temp.ledger, JSON.stringify(initEvent) + '\n', 'utf8');
    const next = event({ event_id: 'lesson-appended' });
    const result = appendLearningEvent(temp.ledger, next);
    assert.equal(result.totalEvents, 2);
    assert.equal(result.appendedEventId, 'lesson-appended');
    const parsed = parseLearningLedger(readFileSync(temp.ledger, 'utf8'));
    assert.deepEqual(parsed.map(item => item.event_id), [initEvent.event_id, 'lesson-appended']);
    assert.equal(existsSync(temp.ledger + '.lock'), false);
  } finally {
    temp.cleanup();
  }
});

test('can create a missing ledger using a valid first observation', () => {
  const temp = fixture();
  try {
    const result = appendLearningEvent(temp.ledger, event({ event_id: 'lesson-first-record' }));
    assert.equal(result.totalEvents, 1);
    assert.equal(parseLearningLedger(readFileSync(temp.ledger, 'utf8')).length, 1);
  } finally {
    temp.cleanup();
  }
});

test('refuses duplicate append without changing existing bytes', () => {
  const temp = fixture();
  try {
    const original = JSON.stringify(initEvent) + '\n';
    writeFileSync(temp.ledger, original, 'utf8');
    assert.throws(() => appendLearningEvent(temp.ledger, event({ event_id: initEvent.event_id })), /Duplicate event_id/);
    assert.equal(readFileSync(temp.ledger, 'utf8'), original);
  } finally {
    temp.cleanup();
  }
});

test('refuses invalid append without changing existing bytes', () => {
  const temp = fixture();
  try {
    const original = JSON.stringify(initEvent) + '\n';
    writeFileSync(temp.ledger, original, 'utf8');
    assert.throws(
      () => appendLearningEvent(temp.ledger, event({ observed: 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456' })),
      /Secret-like value detected/
    );
    assert.equal(readFileSync(temp.ledger, 'utf8'), original);
  } finally {
    temp.cleanup();
  }
});

test('refuses a second initialization record', () => {
  const second = { ...initEvent, event_id: 'second-init-marker' };
  assert.throws(
    () => parseLearningLedger(JSON.stringify(initEvent) + '\n' + JSON.stringify(second) + '\n'),
    /ledger_initialized is reserved/
  );
});

test('refuses to append when another writer owns the lock without deleting it', () => {
  const temp = fixture();
  try {
    writeFileSync(temp.ledger + '.lock', 'locked', 'utf8');
    assert.throws(() => appendLearningEvent(temp.ledger, event({ event_id: 'lesson-locked' })), /locked by another writer/);
    assert.equal(existsSync(temp.ledger), false);
    assert.equal(existsSync(temp.ledger + '.lock'), true);
  } finally {
    temp.cleanup();
  }
});
