import test from 'node:test';
import assert from 'node:assert/strict';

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
