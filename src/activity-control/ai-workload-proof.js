const DAILY_NEURON_LIMIT = 10_000;
const WORKING_NEURON_LIMIT = 6_748;
const INVOCATION_LIMIT = 189;
const MAX_EVIDENCE_AGE_MS = 15 * 60 * 1000;

function fail(code) {
  throw new Error('ai-workload-proof-' + code);
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00.000Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function validIso(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(Date.parse(value)).toISOString() === value;
}

/**
 * Check a complete, measured AI workload evidence bundle offline. This
 * validator does not make provider calls or seed the production AI allowance.
 * A passing result is eligible for independent review only.
 */
export function evaluateAiWorkloadEvidence(evidence, {
  expectedDayUtc,
  now,
  bucketLimits
} = {}) {
  if (!validDay(expectedDayUtc) || !validIso(now) || !bucketLimits ||
      typeof bucketLimits !== 'object' || Array.isArray(bucketLimits)) {
    throw new TypeError('AI workload proof evaluation options are invalid');
  }
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence)) {
    fail('evidence-missing');
  }
  if (evidence.dayUtc !== expectedDayUtc || !validIso(evidence.capturedAt)) {
    fail('day-or-capture-time-invalid');
  }
  const age = Date.parse(now) - Date.parse(evidence.capturedAt);
  if (age < 0 || age > MAX_EVIDENCE_AGE_MS) fail('evidence-stale-or-future');
  if (evidence.allInferencePathsIncluded !== true ||
      evidence.allProfilesAndWorkflowsIncluded !== true ||
      evidence.providerUsageExportComplete !== true ||
      evidence.durableReservationLedgerComplete !== true) {
    fail('workload-coverage-unproven');
  }
  if (typeof evidence.source !== 'string' || !evidence.source.trim() ||
      typeof evidence.sourceReference !== 'string' || !evidence.sourceReference.trim()) {
    fail('source-provenance-missing');
  }
  if (!Array.isArray(evidence.invocations) || evidence.invocations.length > INVOCATION_LIMIT) {
    fail('invocation-inventory-invalid');
  }
  const ids = new Set();
  const reservations = new Set();
  const providerIds = new Set();
  const bucketTotals = Object.create(null);
  const bucketReservedTotals = Object.create(null);
  let actualNeurons = 0;
  let reservedNeurons = 0;
  for (const invocation of evidence.invocations) {
    if (!invocation || typeof invocation !== 'object' || Array.isArray(invocation) ||
        typeof invocation.invocationId !== 'string' || !invocation.invocationId.trim() ||
        typeof invocation.reservationId !== 'string' || !invocation.reservationId.trim() ||
        typeof invocation.providerRequestId !== 'string' || !invocation.providerRequestId.trim() ||
        invocation.provider !== 'cloudflare-workers-ai' ||
        typeof invocation.providerModel !== 'string' ||
        !/^@[a-z0-9][a-z0-9/_-]{2,119}$/iu.test(invocation.providerModel) ||
        typeof invocation.bucket !== 'string' || !invocation.bucket.trim() ||
        !Number.isSafeInteger(invocation.reservedNeurons) || invocation.reservedNeurons < 1 ||
        !Number.isSafeInteger(invocation.actualNeurons) || invocation.actualNeurons < 0 ||
        invocation.status !== 'settled' || invocation.usageSource !== 'measured' ||
        !validIso(invocation.startedAt) || !validIso(invocation.settledAt) ||
        Date.parse(invocation.settledAt) < Date.parse(invocation.startedAt)) {
      fail('invocation-record-invalid');
    }
    if (ids.has(invocation.invocationId) || reservations.has(invocation.reservationId) ||
        providerIds.has(invocation.providerRequestId)) fail('duplicate-invocation-identity');
    ids.add(invocation.invocationId);
    reservations.add(invocation.reservationId);
    providerIds.add(invocation.providerRequestId);
    if (!Number.isSafeInteger(bucketLimits[invocation.bucket]) || bucketLimits[invocation.bucket] < 1) {
      fail('bucket-limit-missing:' + invocation.bucket);
    }
    bucketTotals[invocation.bucket] = (bucketTotals[invocation.bucket] ?? 0) + invocation.actualNeurons;
    bucketReservedTotals[invocation.bucket] =
      (bucketReservedTotals[invocation.bucket] ?? 0) + invocation.reservedNeurons;
    actualNeurons += invocation.actualNeurons;
    reservedNeurons += invocation.reservedNeurons;
    if (!Number.isSafeInteger(actualNeurons) || !Number.isSafeInteger(reservedNeurons)) {
      fail('neuron-total-overflow');
    }
  }
  const reservationRecords = evidence.reservationLedger?.records;
  if (!evidence.reservationLedger || evidence.reservationLedger.complete !== true ||
      !Array.isArray(reservationRecords) || reservationRecords.length !== evidence.invocations.length) {
    fail('reservation-ledger-reconciliation-failed');
  }
  const reservationById = new Map();
  for (const record of reservationRecords) {
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        typeof record.reservationId !== 'string' || !record.reservationId.trim() ||
        typeof record.invocationId !== 'string' || !record.invocationId.trim() ||
        typeof record.bucket !== 'string' || !record.bucket.trim() ||
        record.provider !== 'cloudflare-workers-ai' ||
        typeof record.providerModel !== 'string' ||
        !/^@[a-z0-9][a-z0-9/_-]{2,119}$/iu.test(record.providerModel) ||
        !Number.isSafeInteger(record.reservedNeurons) || record.reservedNeurons < 1 ||
        record.status !== 'settled' || reservationById.has(record.reservationId)) {
      fail('reservation-ledger-reconciliation-failed');
    }
    reservationById.set(record.reservationId, record);
  }
  for (const invocation of evidence.invocations) {
    const record = reservationById.get(invocation.reservationId);
    if (!record || record.invocationId !== invocation.invocationId ||
        record.bucket !== invocation.bucket ||
        record.provider !== invocation.provider ||
        record.providerModel !== invocation.providerModel ||
        record.reservedNeurons !== invocation.reservedNeurons) {
      fail('reservation-ledger-reconciliation-failed');
    }
  }
  if (reservationById.size !== reservations.size) {
    fail('reservation-ledger-reconciliation-failed');
  }

  const providerRecords = evidence.providerUsage?.records;
  if (!evidence.providerUsage || evidence.providerUsage.complete !== true ||
      !Array.isArray(providerRecords) || providerRecords.length !== evidence.invocations.length ||
      evidence.providerUsage.invocationCount !== providerRecords.length) {
    fail('provider-ledger-reconciliation-failed');
  }
  const providerById = new Map();
  let providerMeasuredNeurons = 0;
  for (const record of providerRecords) {
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        typeof record.providerRequestId !== 'string' || !record.providerRequestId.trim() ||
        record.provider !== 'cloudflare-workers-ai' ||
        typeof record.providerModel !== 'string' ||
        !/^@[a-z0-9][a-z0-9/_-]{2,119}$/iu.test(record.providerModel) ||
        !Number.isSafeInteger(record.actualNeurons) || record.actualNeurons < 0 ||
        providerById.has(record.providerRequestId)) {
      fail('provider-ledger-reconciliation-failed');
    }
    providerById.set(record.providerRequestId, record.actualNeurons);
    providerMeasuredNeurons += record.actualNeurons;
    if (!Number.isSafeInteger(providerMeasuredNeurons)) fail('neuron-total-overflow');
  }
  for (const invocation of evidence.invocations) {
    const providerRecord = providerRecords.find(record =>
      record.providerRequestId === invocation.providerRequestId);
    if (!providerById.has(invocation.providerRequestId) ||
        providerById.get(invocation.providerRequestId) !== invocation.actualNeurons ||
        providerRecord.provider !== invocation.provider ||
        providerRecord.providerModel !== invocation.providerModel) {
      fail('provider-ledger-reconciliation-failed');
    }
  }
  if (providerById.size !== providerIds.size ||
      providerMeasuredNeurons !== actualNeurons ||
      evidence.providerUsage.measuredNeurons !== providerMeasuredNeurons) {
    fail('provider-ledger-reconciliation-failed');
  }
  if (actualNeurons > WORKING_NEURON_LIMIT || actualNeurons > DAILY_NEURON_LIMIT ||
      reservedNeurons > WORKING_NEURON_LIMIT || reservedNeurons > DAILY_NEURON_LIMIT) {
    fail('daily-neuron-limit-exceeded');
  }
  for (const bucket of new Set([
    ...Object.keys(bucketTotals), ...Object.keys(bucketReservedTotals)
  ])) {
    if (bucketTotals[bucket] > bucketLimits[bucket] ||
        bucketReservedTotals[bucket] > bucketLimits[bucket]) {
      fail('bucket-neuron-limit-exceeded:' + bucket);
    }
  }
  return Object.freeze({
    status: 'eligible-for-independent-review',
    dayUtc: expectedDayUtc,
    invocationCount: evidence.invocations.length,
    measuredNeurons: actualNeurons,
    reservedNeurons,
    dailyNeuronLimit: DAILY_NEURON_LIMIT,
    workingNeuronLimit: WORKING_NEURON_LIMIT,
    invocationLimit: INVOCATION_LIMIT,
    bucketTotals: Object.freeze(bucketTotals),
    bucketReservedTotals: Object.freeze(bucketReservedTotals),
    productionGrantAllowed: false
  });
}

export const AI_WORKLOAD_PROOF_LIMITS = Object.freeze({
  dailyNeuronLimit: DAILY_NEURON_LIMIT,
  workingNeuronLimit: WORKING_NEURON_LIMIT,
  invocationLimit: INVOCATION_LIMIT,
  maxEvidenceAgeMs: MAX_EVIDENCE_AGE_MS
});
