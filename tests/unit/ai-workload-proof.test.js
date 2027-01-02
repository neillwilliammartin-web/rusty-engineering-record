import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_WORKLOAD_PROOF_LIMITS,
  evaluateAiWorkloadEvidence
} from '../../src/activity-control/ai-workload-proof.js';

const dayUtc = '2027-01-01';
const now = '2027-01-01T19:20:00.000Z';
const bucketLimits = { writing: 4000, verification: 1500, research: 1248 };

function evidence(overrides = {}) {
  const invocations = [{
    invocationId: 'invoke-001',
    reservationId: 'ai-writing:comment:001',
    providerRequestId: 'provider-001',
    provider: 'cloudflare-workers-ai',
    providerModel: '@cf/google/gemma-4-26b-a4b-it',
    bucket: 'writing',
    reservedNeurons: 120,
    actualNeurons: 96,
    status: 'settled',
    usageSource: 'measured',
    startedAt: '2027-01-01T19:00:00.000Z',
    settledAt: '2027-01-01T19:00:02.000Z'
  }];
  return {
    dayUtc,
    capturedAt: '2027-01-01T19:19:00.000Z',
    allInferencePathsIncluded: true,
    allProfilesAndWorkflowsIncluded: true,
    providerUsageExportComplete: true,
    durableReservationLedgerComplete: true,
    source: 'fixture provider and reservation reconciliation',
    sourceReference: 'fixture://ai-usage/2027-01-01',
    invocations,
    reservationLedger: {
      complete: true,
      records: [{
        reservationId: 'ai-writing:comment:001',
        invocationId: 'invoke-001',
        bucket: 'writing',
        provider: 'cloudflare-workers-ai',
        providerModel: '@cf/google/gemma-4-26b-a4b-it',
        reservedNeurons: 120,
        status: 'settled'
      }]
    },
    providerUsage: {
      complete: true, invocationCount: 1, measuredNeurons: 96,
      records: [{
        providerRequestId: 'provider-001',
        provider: 'cloudflare-workers-ai',
        providerModel: '@cf/google/gemma-4-26b-a4b-it',
        actualNeurons: 96
      }]
    },
    ...overrides
  };
}

test('accepts complete measured provider-to-reservation reconciliation for independent review only', () => {
  const result = evaluateAiWorkloadEvidence(evidence(), {
    expectedDayUtc: dayUtc, now, bucketLimits
  });
  assert.equal(result.status, 'eligible-for-independent-review');
  assert.equal(result.invocationCount, 1);
  assert.equal(result.measuredNeurons, 96);
  assert.equal(result.productionGrantAllowed, false);
  assert.equal(AI_WORKLOAD_PROOF_LIMITS.workingNeuronLimit, 6748);
});

test('rejects incomplete inference, profile, provider and reservation coverage', () => {
  for (const field of [
    'allInferencePathsIncluded',
    'allProfilesAndWorkflowsIncluded',
    'providerUsageExportComplete',
    'durableReservationLedgerComplete'
  ]) {
    assert.throws(() => evaluateAiWorkloadEvidence(evidence({ [field]: false }), {
      expectedDayUtc: dayUtc, now, bucketLimits
    }), /workload-coverage-unproven/u);
  }
});

test('rejects estimated, pending or malformed invocation usage', () => {
  const input = evidence();
  input.invocations[0].usageSource = 'estimated';
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /invocation-record-invalid/u);
});

test('requires exact provider count and measured neuron reconciliation', () => {
  const input = evidence({ providerUsage: {
    complete: true, invocationCount: 2, measuredNeurons: 96
  } });
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /provider-ledger-reconciliation-failed/u);
});

test('rejects duplicate reservation identities and unaccounted provider requests', () => {
  const input = evidence();
  input.invocations.push({
    ...input.invocations[0],
    invocationId: 'invoke-002'
  });
  input.providerUsage.invocationCount = 2;
  input.providerUsage.measuredNeurons = 192;
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /duplicate-invocation-identity/u);
});

test('enforces daily, invocation and per-bucket ceilings', () => {
  const input = evidence();
  input.invocations[0].actualNeurons = 1600;
  input.providerUsage.measuredNeurons = 1600;
  input.providerUsage.records[0].actualNeurons = 1600;
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits: { writing: 1000 }
  }), /bucket-neuron-limit-exceeded:writing/u);
  const tooMany = evidence({
    invocations: Array.from({ length: AI_WORKLOAD_PROOF_LIMITS.invocationLimit + 1 }, () => ({}))
  });
  assert.throws(() => evaluateAiWorkloadEvidence(tooMany, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /invocation-inventory-invalid/u);
});

test('rejects stale or future evidence and does not expose production grant authority', () => {
  assert.throws(() => evaluateAiWorkloadEvidence(evidence({
    capturedAt: '2027-01-01T19:00:00.000Z'
  }), { expectedDayUtc: dayUtc, now, bucketLimits }), /evidence-stale-or-future/u);
  const result = evaluateAiWorkloadEvidence(evidence(), {
    expectedDayUtc: dayUtc, now, bucketLimits
  });
  assert.equal(result.productionGrantAllowed, false);
});


test('enforces the reservation ceiling separately from measured provider consumption', () => {
  const input = evidence();
  input.invocations[0].reservedNeurons = AI_WORKLOAD_PROOF_LIMITS.workingNeuronLimit + 1;
  input.reservationLedger.records[0].reservedNeurons = AI_WORKLOAD_PROOF_LIMITS.workingNeuronLimit + 1;
  input.reservationLedger.records[0].reservedNeurons = input.invocations[0].reservedNeurons;
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /daily-neuron-limit-exceeded/u);
});

test('enforces the measured working ceiling even when the reservation estimate was small', () => {
  const input = evidence();
  input.invocations[0].actualNeurons = AI_WORKLOAD_PROOF_LIMITS.workingNeuronLimit + 1;
  input.providerUsage.measuredNeurons = input.invocations[0].actualNeurons;
  input.providerUsage.records[0].actualNeurons = input.invocations[0].actualNeurons;
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /daily-neuron-limit-exceeded/u);
});


test('rejects provider request IDs or per-request measured Neurons that do not reconcile', () => {
  const input = evidence();
  input.providerUsage.records[0].providerRequestId = 'unmatched-provider-request';
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /provider-ledger-reconciliation-failed/u);
  const mismatchedUsage = evidence();
  mismatchedUsage.providerUsage.records[0].actualNeurons = 95;
  assert.throws(() => evaluateAiWorkloadEvidence(mismatchedUsage, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /provider-ledger-reconciliation-failed/u);
});


test('requires exact Workers AI provider and model attribution across invocation, reservation and provider usage', () => {
  const wrongInvocation = evidence();
  wrongInvocation.invocations[0].providerModel = '@cf/meta/another-model';
  assert.throws(() => evaluateAiWorkloadEvidence(wrongInvocation, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /reservation-ledger-reconciliation-failed/u);

  const wrongProvider = evidence();
  wrongProvider.providerUsage.records[0].provider = 'unknown-provider';
  assert.throws(() => evaluateAiWorkloadEvidence(wrongProvider, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /provider-ledger-reconciliation-failed/u);

  const missingModel = evidence();
  delete missingModel.invocations[0].providerModel;
  assert.throws(() => evaluateAiWorkloadEvidence(missingModel, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /invocation-record-invalid/u);
});

test('requires every durable reservation to reconcile by reservation, invocation, bucket and reserved amount', () => {
  const missing = evidence();
  missing.reservationLedger.records = [];
  assert.throws(() => evaluateAiWorkloadEvidence(missing, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /reservation-ledger-reconciliation-failed/u);

  const mismatch = evidence();
  mismatch.reservationLedger.records[0].invocationId = 'different-invocation';
  assert.throws(() => evaluateAiWorkloadEvidence(mismatch, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /reservation-ledger-reconciliation-failed/u);
});

test('enforces per-bucket reservation totals as well as measured provider usage', () => {
  const input = evidence();
  input.invocations[0].reservedNeurons = 4001;
  input.reservationLedger.records[0].reservedNeurons = 4001;
  assert.throws(() => evaluateAiWorkloadEvidence(input, {
    expectedDayUtc: dayUtc, now, bucketLimits
  }), /bucket-neuron-limit-exceeded:writing/u);
});
