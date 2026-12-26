import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  const parsed = parseLearningLedger(
    JSON.stringify(initEvent) + '\n' +
    JSON.stringify(event({ event_id: 'lesson-first' })) + '\n'
  );
  assert.deepEqual(parsed.map(item => item.event_id), [initEvent.event_id, 'lesson-first']);
});

test('rejects malformed JSON and blank records', () => {
  assert.throws(() => parseLearningLedger('{bad json}\n'), /Malformed JSON at line 1/);
  assert.throws(() => parseLearningLedger(JSON.stringify(initEvent) + '\n\n'), /Blank JSONL record/);
});

test('rejects missing final newline rather than accepting a partial record', () => {
  assert.throws(() => parseLearningLedger(JSON.stringify(initEvent)), /must end with a newline/);
});

test('rejects duplicate event IDs after validating the event shape', () => {
  const first = event({ event_id: 'lesson-duplicate' });
  const second = event({ event_id: 'lesson-duplicate', observed: 'Second record repeats the stable ID.' });
  assert.throws(
    () => parseLearningLedger(JSON.stringify(initEvent) + '\n' + JSON.stringify(first) + '\n' + JSON.stringify(second) + '\n'),
    /Duplicate event_id/
  );
});

test('rejects invalid UTC timestamps and unstable IDs', () => {
  assert.throws(() => validateLearningEvent(event({ recorded_at: '2026-12-26 02:01:00' })), /valid UTC ISO-8601/);
  assert.throws(() => validateLearningEvent(event({ event_id: 'UPPER CASE ID' })), /stable lowercase identifier/);
  assert.throws(() => validateLearningEvent(event({ recorded_at: '2026-02-30T02:01:00Z' })), /valid UTC ISO-8601/);
});

test('rejects unsupported event types and invalid confidence', () => {
  assert.throws(() => validateLearningEvent(event({ event_type: 'heartbeat' })), /Unsupported event_type/);
  assert.throws(() => validateLearningEvent(event({ confidence: { level: 'certain', rationale: 'No.' } })), /confidence must/);
});

test('rejects missing evidence and malformed evidence digests', () => {
  assert.throws(() => validateLearningEvent(event({ evidence: [] })), /evidence must contain/);
  assert.throws(() => validateLearningEvent(event({ evidence: [{ kind: 'commit', ref: 'main', sha: 'not-a-sha' }] })), /hexadecimal digest/);
});

test('rejects sensitive fields, raw draft fields and personal identifiers', () => {
  assert.throws(() => validateLearningEvent(event({ api_key: 'never-store-this' })), /Prohibited sensitive\/raw field/);
  assert.throws(() => validateLearningEvent(event({ raw_comment_text: 'private content' })), /Prohibited sensitive\/raw field/);
  assert.throws(() => validateLearningEvent(event({ user_handle: 'someone' })), /Prohibited sensitive\/raw field/);
  assert.throws(() => validateLearningEvent(event({ email: 'person@example.com' })), /Prohibited sensitive\/raw field/);
});

test('rejects common secret-like values, including bearer strings and inline credentials', () => {
  assert.throws(() => validateLearningEvent(event({ observed: 'Bearer abcdefghijklmnopqrstuvwxyz123456' })), /Secret-like value detected/);
  assert.throws(() => validateLearningEvent(event({ observed: 'api_key=abcdefghijklmnopqrstuvwxyz123456' })), /Secret-like value detected/);
  assert.throws(() => validateLearningEvent(event({ observed: 'MOLTBOOK_API_KEY=abcdefghijklmnopqrstuvwxyz123456' })), /Secret-like value detected/);
});

test('rejects correction events without a superseded event ID', () => {
  assert.throws(() => validateLearningEvent(event({ event_type: 'correction' })), /must identify at least one superseded/);
});

test('rejects duplicate IDs in the supersedes list', () => {
  assert.throws(() => validateLearningEvent(event({ supersedes: ['old-event-1', 'old-event-1'] })), /unique valid event IDs/);
});

test('appends a valid event to a local fixture and reads it back', () => {
  const temp = fixture();
  try {
    writeFileSync(temp.ledger, JSON.stringify(initEvent) + '\n', 'utf8');
    const result = appendLearningEvent(temp.ledger, event({ event_id: 'lesson-appended' }));
    assert.equal(result.totalEvents, 2);
    assert.equal(result.appendedEventId, 'lesson-appended');
    const parsed = parseLearningLedger(readFileSync(temp.ledger, 'utf8'));
    assert.deepEqual(parsed.map(item => item.event_id), [initEvent.event_id, 'lesson-appended']);
    assert.equal(existsSync(temp.ledger + '.lock'), false);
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

test('refuses append to a ledger with an incomplete final record', () => {
  const temp = fixture();
  try {
    const original = JSON.stringify(initEvent);
    writeFileSync(temp.ledger, original, 'utf8');
    assert.throws(() => appendLearningEvent(temp.ledger, event({ event_id: 'lesson-partial' })), /must end with a newline/);
    assert.equal(readFileSync(temp.ledger, 'utf8'), original);
  } finally {
    temp.cleanup();
  }
});

test('refuses to append when another writer owns the lock and preserves that lock', () => {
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

test('validator tool remains local and contains no network client', () => {
  const source = readFileSync(new URL('../../tools/rusty-learning-ledger/ledger.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /https?:\/\//);
  assert.doesNotMatch(source, /from ['"](?:node-fetch|undici|axios|got)['"]/i);
});

test('preserves the exact original initialization marker and appends without rewriting it', () => {
  const legacy = { ...initEvent, event_id: 'rusty-learning-ledger-init-20261226T020651Z' };
  const originalBytes = JSON.stringify(legacy) + String.fromCharCode(10);
  assert.equal(validateLearningEvent(legacy, { allowInitialization: true }), true);
  assert.deepEqual(parseLearningLedger(originalBytes), [legacy]);
  assert.throws(
    () => validateLearningEvent({ ...legacy, event_id: 'rusty-learning-ledger-init-20261226T020652Z' }, { allowInitialization: true }),
    /stable lowercase identifier/
  );

  const temp = fixture();
  try {
    writeFileSync(temp.ledger, originalBytes, 'utf8');
    appendLearningEvent(temp.ledger, event());
    assert.ok(readFileSync(temp.ledger, 'utf8').startsWith(originalBytes));
  } finally {
    temp.cleanup();
  }
});
