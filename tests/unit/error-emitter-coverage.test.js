import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createHeartbeatEvent,
  classifyErrorDetails,
  GENUINE_ERROR_EVENT_TYPES,
  CONDITIONAL_ERROR_EVENT_TYPES
} from '../../src/application/heartbeat-reporting.js';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const sourceRoot = resolve(repositoryRoot, 'src');

function eventTypeLiterals(source) {
  const literals = new Set();
  for (const match of source.matchAll(/\btype\s*:\s*(['"])([a-z][a-z0-9-]+)\1/gu)) {
    literals.add(match[2]);
  }
  // A ternary event type can span lines; inspect only a bounded expression window.
  for (const match of source.matchAll(/\btype\s*:\s*[\s\S]{0,120}?\?\s*(['"])([a-z][a-z0-9-]+)\1\s*:\s*(['"])([a-z][a-z0-9-]+)\3/gu)) {
    literals.add(match[2]);
    literals.add(match[4]);
  }
  return [...literals];
}

async function listSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listSourceFiles(fullPath));
    else if (entry.isFile() && /\.m?js$/u.test(entry.name)) files.push(fullPath);
  }
  return files;
}

test('event type inventory recognises direct and conditional literals across line breaks', () => {
  const source = `
    const direct = {
      type:
        'research-profile-failed'
    };
    const conditional = {
      type: shouldFail
        ? 'worker-step-failed'
        : 'worker-step-finished'
    };
  `;
  assert.deepEqual(eventTypeLiterals(source).sort(), [
    'research-profile-failed', 'worker-step-failed', 'worker-step-finished'
  ]);
});

test('every literal genuine-error event emitter is inventoried and classified', async () => {
  const emittedTypes = new Set();
  for (const path of await listSourceFiles(sourceRoot)) {
    const source = await readFile(path, 'utf8');
    for (const eventType of eventTypeLiterals(source)) {
      if (!/(?:error|failed)/iu.test(eventType) && !CONDITIONAL_ERROR_EVENT_TYPES.includes(eventType)) continue;
      assert.ok(
        [...GENUINE_ERROR_EVENT_TYPES, ...CONDITIONAL_ERROR_EVENT_TYPES].includes(eventType),
        `Unregistered genuine-error emitter ${eventType} in ${path}`
      );
      emittedTypes.add(eventType);
    }
  }

  assert.deepEqual(
    [...emittedTypes].sort(),
    ['error-detected', 'notification-inbox-unavailable', 'profile-check-unavailable', 'research-profile-failed', 'worker-step-failed', 'worker-step-finished']
  );

  for (const [index, type] of [...emittedTypes].sort().entries()) {
    const event = createHeartbeatEvent({
      id: 'emitter-contract-' + index,
      heartbeatId: 'hb-emitter-contract',
      at: '2026-12-20T04:00:00.000Z',
      type,
      description: 'A genuine failure occurred.',
      details: { error: true, status: 'failed', completed: false }
    });
    assert.match(event.details.errorCode, /^RST-[A-Z]+-\d{3}$/u, type);
    assert.ok(event.details.errorDescription.trim().length > 0, type);
    assert.ok(event.details.errorCategory.trim().length > 0, type);
    assert.ok(event.details.affectedTask.trim().length > 0, type);
    assert.ok(event.details.nextStep.trim().length > 0, type);
  }

  const conditionalCases = [
    ['notification-inbox-unavailable', { errorCode: 'CONNECTION_FAILED' }, 'RST-NET-001'],
    ['profile-check-unavailable', { errorCode: 'CONNECTION_FAILED' }, 'RST-PUB-002'],
    ['research-profile-execution', { status: 'failed', completed: false }, 'RST-RUN-004'],
    ['worker-step-finished', { reason: 'ai-post-ai-provider-error' }, 'RST-AI-002'],
    ['public-action-held', { reason: 'verification-answer-rejected' }, 'RST-VER-001']
  ];
  for (const [index, [type, details, expectedCode]] of conditionalCases.entries()) {
    const event = createHeartbeatEvent({
      id: 'conditional-emitter-' + index,
      heartbeatId: 'hb-emitter-contract',
      at: '2026-12-20T04:00:00.000Z',
      type,
      description: 'A conditionally genuine failure occurred.',
      details
    });
    assert.equal(event.details.errorCode, expectedCode, type);
    assert.ok(event.details.errorDescription.trim().length > 0, type);
  }

  for (const [index, type] of CONDITIONAL_ERROR_EVENT_TYPES.entries()) {
    const normalDetails = type === 'research-profile-execution'
      ? { status: 'completed', completed: true }
      : type === 'worker-step-finished'
        ? { reason: 'completed' }
        : {};
    const event = createHeartbeatEvent({
      id: 'conditional-normal-' + index,
      heartbeatId: 'hb-emitter-contract',
      at: '2026-12-20T04:00:00.000Z',
      type,
      description: 'A normal or unavailable outcome occurred.',
      details: normalDetails
    });
    assert.equal(event.details.errorCode, undefined, type);
  }
});

test('every registered unconditional error event type has a complete stable classification', () => {
  assert.deepEqual([...GENUINE_ERROR_EVENT_TYPES].sort(), [
    'error-detected',
    'research-profile-execution-failed',
    'research-profile-failed',
    'worker-step-failed'
  ]);
  for (const type of GENUINE_ERROR_EVENT_TYPES) {
    const classified = classifyErrorDetails(type, {
      error: true,
      reason: 'unexpected-runtime-failure',
      affectedTask: 'registered emitter coverage'
    });
    assert.match(classified.errorCode, /^RST-[A-Z]+-\d{3}$/u, type);
    assert.ok(classified.errorDescription?.trim(), type);
    assert.ok(classified.errorCategory?.trim(), type);
    assert.ok(classified.affectedTask?.trim(), type);
    assert.ok(classified.nextStep?.trim(), type);
    assert.equal(classified.affectedTask, 'registered emitter coverage');
  }
});

test('every registered conditional error event type has a positive and normal-outcome guard', () => {
  const failingDetails = {
    'notification-inbox-unavailable': { errorCode: 'CONNECTION_FAILED' },
    'profile-check-unavailable': { errorCode: 'CONNECTION_FAILED' },
    'research-profile-execution': { status: 'failed', completed: false },
    'worker-step-finished': { reason: 'ai-post-ai-provider-error' }
  };
  for (const type of CONDITIONAL_ERROR_EVENT_TYPES) {
    const failure = classifyErrorDetails(type, failingDetails[type]);
    assert.match(failure.errorCode, /^RST-[A-Z]+-\d{3}$/u, type);
    assert.ok(failure.errorDescription?.trim(), type);
    assert.ok(failure.errorCategory?.trim(), type);
    assert.ok(failure.affectedTask?.trim(), type);
    assert.ok(failure.nextStep?.trim(), type);
    const normal = classifyErrorDetails(type, {});
    assert.equal(normal.errorCode, undefined, type);
  }
});

test('conditional emitters distinguish genuine failures from normal unavailable or completed outcomes', () => {
  const benignCases = [
    ['notification-inbox-unavailable', { reason: 'offline-no-network' }],
    ['notification-inbox-unavailable', { reason: 'isolated-no-network' }],
    ['profile-check-unavailable', { reason: 'test-no-network' }],
    ['research-profile-execution', { status: 'completed', completed: true }],
    ['worker-step-finished', { reason: 'completed' }]
  ];
  for (const [type, details] of benignCases) {
    assert.equal(classifyErrorDetails(type, details).errorCode, undefined, type);
  }

  const writingPipelineFailure = classifyErrorDetails('worker-step-finished', {
    reason: 'ai-post-ai-writing-pipeline-error'
  });
  assert.equal(writingPipelineFailure.errorCode, 'RST-WRITE-001');
  assert.equal(writingPipelineFailure.errorCategory, 'writing-pipeline');
});

test('conditional failure emitters also produce complete, stable classifications', () => {
  const cases = [
    ['notification-inbox-unavailable', { error: true, errorCode: 'CONNECTION_FAILED' }, 'RST-NET-001'],
    ['profile-check-unavailable', { error: true, errorCode: 'CONNECTION_FAILED' }, 'RST-PUB-002'],
    ['research-profile-execution', { status: 'failed', completed: false }, 'RST-RUN-004'],
    ['worker-step-finished', { reason: 'ai-post-ai-provider-error' }, 'RST-AI-002'],
    ['error-detected', { reason: 'verification-answer-rejected' }, 'RST-VER-001']
  ];
  for (const [type, details, expectedCode] of cases) {
    const classified = classifyErrorDetails(type, details);
    assert.equal(classified.errorCode, expectedCode, type);
    assert.ok(classified.errorDescription?.trim(), type);
    assert.ok(classified.errorCategory?.trim(), type);
    assert.ok(classified.affectedTask?.trim(), type);
    assert.ok(classified.nextStep?.trim(), type);
  }
});
