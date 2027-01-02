const REQUIRED_METRICS = Object.freeze([
  'requests',
  'durationGbSeconds',
  'storageBytes',
  'sqliteRowsRead',
  'sqliteRowsWritten'
]);

const PROVIDER_RESERVE = 0.25;

function fail(code) {
  throw new Error('durable-object-budget-proof-' + code);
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

function finiteNonNegative(value) {
  return Number.isFinite(value) && value >= 0;
}

/**
 * Evaluate account-wide Durable Object usage evidence without accessing
 * Cloudflare or granting production authority. Each projectedAccountTotal
 * includes observed usage plus forecast usage through UTC midnight.
 *
 * A PASS means only that the supplied evidence is structurally complete and
 * leaves the protected provider reserve intact. It is not a signed provider
 * attestation and must not be wired directly to the production AI grant gate.
 */
export function evaluateDurableObjectBudgetEvidence(evidence, {
  expectedDayUtc,
  now,
  maxAgeMs = 15 * 60 * 1000
} = {}) {
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence)) {
    fail('evidence-missing');
  }
  if (!validDay(expectedDayUtc) || !validIso(now) || !Number.isSafeInteger(maxAgeMs) ||
      maxAgeMs < 0 || maxAgeMs > 60 * 60 * 1000) {
    throw new TypeError('durable-object-budget-proof-evaluation-options-invalid');
  }
  if (evidence.dayUtc !== expectedDayUtc || evidence.windowStart !== expectedDayUtc + 'T00:00:00.000Z' ||
      evidence.windowEnd !== new Date(Date.parse(expectedDayUtc + 'T00:00:00.000Z') + 86_400_000).toISOString()) {
    fail('utc-window-mismatch');
  }
  if (!validIso(evidence.capturedAt)) fail('capture-time-invalid');
  const age = Date.parse(now) - Date.parse(evidence.capturedAt);
  if (age < 0 || age > maxAgeMs) fail('evidence-stale-or-future');
  if (evidence.accountWide !== true || evidence.allWorkersIncluded !== true ||
      evidence.allNamespacesIncluded !== true || evidence.otherWorkloadsIncluded !== true) {
    fail('account-wide-coverage-unproven');
  }
  if (typeof evidence.source !== 'string' || !evidence.source.trim() ||
      typeof evidence.sourceReference !== 'string' || !evidence.sourceReference.trim()) {
    fail('source-provenance-missing');
  }
  if (!evidence.metrics || typeof evidence.metrics !== 'object' || Array.isArray(evidence.metrics)) {
    fail('metrics-missing');
  }

  const results = {};
  for (const metric of REQUIRED_METRICS) {
    const value = evidence.metrics[metric];
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        !finiteNonNegative(value.planLimit) || value.planLimit <= 0 ||
        !finiteNonNegative(value.observedAccountTotal) ||
        !finiteNonNegative(value.projectedRemainingAccountUsage)) {
      fail('metric-invalid:' + metric);
    }
    const projectedAccountTotal = value.observedAccountTotal +
      value.projectedRemainingAccountUsage;
    if (!Number.isFinite(projectedAccountTotal)) fail('metric-overflow:' + metric);
    const rustyCeiling = value.planLimit * (1 - PROVIDER_RESERVE);
    if (projectedAccountTotal > rustyCeiling) {
      fail('provider-reserve-breached:' + metric);
    }
    results[metric] = Object.freeze({
      planLimit: value.planLimit,
      observedAccountTotal: value.observedAccountTotal,
      projectedRemainingAccountUsage: value.projectedRemainingAccountUsage,
      projectedAccountTotal,
      rustyCeiling,
      headroomAfterProjection: rustyCeiling - projectedAccountTotal
    });
  }

  return Object.freeze({
    status: 'eligible-for-independent-review',
    dayUtc: expectedDayUtc,
    capturedAt: evidence.capturedAt,
    providerReserve: PROVIDER_RESERVE,
    metrics: Object.freeze(results),
    productionGrantAllowed: false
  });
}

export const DURABLE_OBJECT_BUDGET_REQUIRED_METRICS = REQUIRED_METRICS;
export const DURABLE_OBJECT_PROVIDER_RESERVE = PROVIDER_RESERVE;
