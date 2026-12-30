import test from 'node:test';
import assert from 'node:assert/strict';

import { classifyErrorDetails } from '../../src/application/heartbeat-reporting.js';
import {
  ERROR_CODE_CATALOGUE,
  safeErrorSourceCode,
  safeErrorSourceCodeFromError,
  safeErrorSourceFrameFromError
} from '../../src/application/error-catalogue.js';

test('the lightweight error catalogue retains the established public classifications', () => {
  assert.equal(ERROR_CODE_CATALOGUE.ETIMEDOUT.errorCode, 'RST-NET-003');
  assert.equal(ERROR_CODE_CATALOGUE['1102'].errorCode, 'RST-RES-003');
  assert.equal(safeErrorSourceCode('ETIMEDOUT'), 'ETIMEDOUT');
  assert.equal(safeErrorSourceCode('RST-RES-001'), 'RST-RES-001');
  assert.equal(safeErrorSourceCode('untrusted-provider-text'), null);
});

test('safe source-code extraction traverses only the bounded cause chain', () => {
  const root = Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
  const wrapped = Object.assign(new Error('wrapped'), { cause: root });
  assert.equal(safeErrorSourceCodeFromError(wrapped), 'ETIMEDOUT');
  assert.equal(safeErrorSourceCodeFromError(Object.assign(new Error('D1'), { code: 7500 })), 'D1_ERROR');
  assert.equal(safeErrorSourceCodeFromError(new Error('no safe code')), null);
});

test('safe source-frame extraction returns only a filename and numeric frame', () => {
  const error = new Error('safe frame');
  error.stack = ['Error: safe frame', '    at scheduled (scheduled-handler.js:42:7)'].join('\n');
  assert.equal(safeErrorSourceFrameFromError(error), 'scheduled-handler.js:42:7');
});


test('every canonical error code resolves to one stable plain-English catalogue entry', () => {
  const codes = [...new Set(Object.values(ERROR_CODE_CATALOGUE).map(entry => entry.errorCode))];
  assert.ok(codes.length >= 20, 'the catalogue should cover the established error families');
  for (const code of codes) {
    const expected = ERROR_CODE_CATALOGUE[code] ??
      Object.values(ERROR_CODE_CATALOGUE).find(entry => entry.errorCode === code);
    const classified = classifyErrorDetails('error-detected', {
      error: true,
      errorCode: code
    });
    assert.equal(classified.errorCode, code, code);
    assert.equal(classified.errorDescription, expected.errorDescription, code);
    assert.equal(classified.errorCategory, expected.errorCategory, code);
    assert.ok(classified.errorDescription.trim(), code);
  }
});

test('canonical direct resource and unknown codes retain their own owner-facing descriptions', () => {
  const cases = [
    ['RST-RES-001', 'resource'],
    ['RST-RES-004', 'resource'],
    ['RST-RUN-004', 'runtime'],
    ['RST-RUN-005', 'runtime'],
    ['RST-PUB-002', 'public-readback'],
    ['RST-UNK-001', 'unknown']
  ];
  for (const [code, category] of cases) {
    const classified = classifyErrorDetails('error-detected', { error: true, errorCode: code });
    assert.equal(classified.errorCode, code);
    assert.equal(classified.errorCategory, category);
    assert.ok(classified.errorDescription.length > 10);
  }
});


test('D1 governor safety holds map to the canonical resource warning', () => {
  for (const sourceCode of [
    'd1-account-usage-snapshot-unavailable',
    'd1-account-usage-snapshot-stale',
    'd1-account-usage-snapshot-invalid',
    'daily-working-budget-exhausted',
    'account-snapshot-regressed',
    'd1-governor-state-unknown',
    'd1-governor-heartbeat-in-flight',
    'd1-governor-reservation-missing',
    'd1-governor-step-read-budget-exhausted',
    'd1-governor-step-write-budget-exhausted',
    'd1-governor-heartbeat-read-budget-exhausted',
    'd1-governor-heartbeat-write-budget-exhausted',
    'd1-governor-settlement-unknown'
  ]) {
    assert.equal(ERROR_CODE_CATALOGUE[sourceCode]?.errorCode, 'RST-RES-006');
  }
  const canonical = ERROR_CODE_CATALOGUE['RST-RES-006'];
  assert.equal(canonical.errorCategory, 'resource');
  assert.equal(canonical.severity, 'warning');
  assert.equal(canonical.retryable, true);
  assert.match(canonical.errorDescription, /account-wide D1 Free allowance/u);
});
