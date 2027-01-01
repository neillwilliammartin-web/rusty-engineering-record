import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DURABLE_OBJECT_BUDGET_REQUIRED_METRICS,
  DURABLE_OBJECT_PROVIDER_RESERVE,
  evaluateDurableObjectBudgetEvidence
} from '../../src/activity-control/durable-object-budget-proof.js';

const dayUtc = '2027-01-01';
const now = '2027-01-01T19:15:00.000Z';

function evidence(overrides = {}) {
  const metrics = Object.fromEntries(DURABLE_OBJECT_BUDGET_REQUIRED_METRICS.map(name => [
    name,
    { planLimit: 1000, observedAccountTotal: 300, projectedRemainingAccountUsage: 100 }
  ]));
  return {
    dayUtc,
    windowStart: dayUtc + 'T00:00:00.000Z',
    windowEnd: '2027-01-02T00:00:00.000Z',
    capturedAt: '2027-01-01T19:10:00.000Z',
    accountWide: true,
    allWorkersIncluded: true,
    allNamespacesIncluded: true,
    otherWorkloadsIncluded: true,
    source: 'fixture usage report',
    sourceReference: 'fixture://do-account-usage/2027-01-01',
    metrics,
    ...overrides
  };
}

test('accepts complete fresh account-wide evidence while preserving the provider reserve', () => {
  const result = evaluateDurableObjectBudgetEvidence(evidence(), { expectedDayUtc: dayUtc, now });
  assert.equal(result.status, 'eligible-for-independent-review');
  assert.equal(result.providerReserve, 0.25);
  assert.equal(DURABLE_OBJECT_PROVIDER_RESERVE, 0.25);
  assert.equal(result.productionGrantAllowed, false);
  assert.equal(result.metrics.requests.projectedAccountTotal, 400);
  assert.equal(result.metrics.requests.rustyCeiling, 750);
  assert.equal(result.metrics.requests.headroomAfterProjection, 350);
});

test('rejects missing or incomplete account-wide worker and namespace coverage', () => {
  for (const field of ['accountWide', 'allWorkersIncluded', 'allNamespacesIncluded', 'otherWorkloadsIncluded']) {
    const input = evidence({ [field]: false });
    assert.throws(
      () => evaluateDurableObjectBudgetEvidence(input, { expectedDayUtc: dayUtc, now }),
      /account-wide-coverage-unproven/u
    );
  }
});

test('rejects stale, future-dated and wrong-day evidence', () => {
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    evidence({ capturedAt: '2027-01-01T18:00:00.000Z' }), { expectedDayUtc: dayUtc, now }
  ), /evidence-stale-or-future/u);
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    evidence({ capturedAt: '2027-01-01T19:16:00.000Z' }), { expectedDayUtc: dayUtc, now }
  ), /evidence-stale-or-future/u);
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    evidence({ dayUtc: '2026-12-31' }), { expectedDayUtc: dayUtc, now }
  ), /utc-window-mismatch/u);
});

test('requires all five account-wide usage dimensions and valid numeric bounds', () => {
  const missing = evidence();
  delete missing.metrics.sqliteRowsWritten;
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    missing, { expectedDayUtc: dayUtc, now }
  ), /metric-invalid:sqliteRowsWritten/u);

  const missingStorage = evidence();
  delete missingStorage.metrics.storageBytes;
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    missingStorage, { expectedDayUtc: dayUtc, now }
  ), /metric-invalid:storageBytes/u);

  const invalid = evidence();
  invalid.metrics.durationGbSeconds.planLimit = -1;
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    invalid, { expectedDayUtc: dayUtc, now }
  ), /metric-invalid:durationGbSeconds/u);
});

test('rejects a projection that consumes the protected 25 percent provider reserve', () => {
  const input = evidence();
  input.metrics.sqliteRowsRead.projectedRemainingAccountUsage = 451;
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    input, { expectedDayUtc: dayUtc, now }
  ), /provider-reserve-breached:sqliteRowsRead/u);
});

test('requires source provenance and never reports production grant authority', () => {
  const input = evidence({ sourceReference: '' });
  assert.throws(() => evaluateDurableObjectBudgetEvidence(
    input, { expectedDayUtc: dayUtc, now }
  ), /source-provenance-missing/u);
  const result = evaluateDurableObjectBudgetEvidence(evidence(), { expectedDayUtc: dayUtc, now });
  assert.equal(result.productionGrantAllowed, false);
});
