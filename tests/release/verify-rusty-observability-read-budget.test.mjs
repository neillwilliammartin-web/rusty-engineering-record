import assert from 'node:assert/strict';
import test from 'node:test';

import { evaluateObservabilityReadBudget, OBSERVABILITY_SCHEDULED_CPU_FILTERS } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

test('uses the narrow indexed Worker invocation filters and validates the exact heartbeat locally', () => {
  assert.deepEqual(OBSERVABILITY_SCHEDULED_CPU_FILTERS, [
    {
      key: '$workers.scriptName',
      operation: 'eq',
      type: 'string',
      value: 'rusty-moltbook-live'
    },
    {
      key: '$workers.eventType',
      operation: 'eq',
      type: 'string',
      value: 'scheduled'
    }
  ]);
  assert.equal(
    OBSERVABILITY_SCHEDULED_CPU_FILTERS.some(filter => filter.key === 'heartbeatId'),
    false,
    'the exact heartbeat ID is verified against returned event records, not used as an unindexed scan filter'
  );
});

test('accepts the exact-slot CPU sample measured from the natural 07:45 invocation', () => {
  assert.deepEqual(
    evaluateObservabilityReadBudget({
      rows_read: 1_091_487,
      bytes_read: 10_376_565
    }),
    {
      rowsRead: 1_091_487,
      bytesRead: 10_376_565
    }
  );
});

test('accepts the exact configured row and byte ceilings', () => {
  assert.deepEqual(
    evaluateObservabilityReadBudget({
      rows_read: 1_250_000,
      bytes_read: 50_000_000
    }),
    {
      rowsRead: 1_250_000,
      bytesRead: 50_000_000
    }
  );
});

test('fails closed when the exact-slot row ceiling is exceeded', () => {
  assert.throws(
    () => evaluateObservabilityReadBudget({
      rows_read: 1_250_001,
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
