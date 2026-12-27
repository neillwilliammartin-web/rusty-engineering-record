import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluateObservabilityReadBudget } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

test('rejects the previous one-minute CPU query above the protected 1M-row ceiling', () => {
  assert.throws(
    () => evaluateObservabilityReadBudget({
      rows_read: 1_091_487,
      bytes_read: 10_376_565
    }),
    /bounded read budget/u
  );
});

test('accepts the exact one-second CPU sample below the protected row ceiling', () => {
  assert.deepEqual(
    evaluateObservabilityReadBudget({
      rows_read: 995_791,
      bytes_read: 9_465_810
    }),
    {
      rowsRead: 995_791,
      bytesRead: 9_465_810
    }
  );
});

test('accepts the exact configured row and byte ceilings', () => {
  assert.deepEqual(
    evaluateObservabilityReadBudget({
      rows_read: 1_000_000,
      bytes_read: 50_000_000
    }),
    {
      rowsRead: 1_000_000,
      bytesRead: 50_000_000
    }
  );
});

test('fails closed when the exact-slot row ceiling is exceeded', () => {
  assert.throws(
    () => evaluateObservabilityReadBudget({
      rows_read: 1_000_001,
      bytes_read: 10_000_000
    }),
    /bounded read budget/u
  );
});

test('fails closed when the exact-slot byte ceiling is exceeded', () => {
  assert.throws(
    () => evaluateObservabilityReadBudget({
      rows_read: 1_000_000,
      bytes_read: 50_000_001
    }),
    /bounded read budget/u
  );
});

test('fails closed when Cloudflare omits or corrupts read counters', () => {
  assert.throws(
    () => evaluateObservabilityReadBudget({ bytes_read: 1_000 }),
    /missing or invalid Observability rows read/u
  );
  assert.throws(
    () => evaluateObservabilityReadBudget({ rows_read: 1_000, bytes_read: -1 }),
    /missing or invalid Observability bytes read/u
  );
});
