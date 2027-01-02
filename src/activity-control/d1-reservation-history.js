import { verifyD1ActivitySnapshot } from './d1-activity-snapshot.js';

function fail(code) {
  throw new Error('d1-reservation-history-' + code);
}

function sectionRows(snapshot, section) {
  return snapshot[section].pages.flatMap(page => page.rows);
}

function canonicalRow(row) {
  // Preserve the complete source row, including optional/null fields and
  // source JSON strings. This is evidence, never an operational reservation.
  return JSON.stringify(row);
}

/**
 * Produce a deterministic, read-only reconciliation view of D1 reservation
 * history. The returned sourceRowJson values preserve every source field.
 * No target store is written and no reservation can be claimed or settled.
 */
export async function reconcileD1ReservationHistory(snapshot) {
  const verified = await verifyD1ActivitySnapshot(snapshot);
  const jobs = new Map(sectionRows(snapshot, 'runtimeRecords')
    .filter(row => row.record_type === 'job')
    .map(row => {
      let payload;
      try { payload = JSON.parse(row.payload_json); } catch { fail('job-payload-invalid'); }
      return [row.record_id, { row, payload: payload.payload ?? payload }];
    }));

  const communityOwnersByKey = new Map();
  for (const [jobId, job] of jobs) {
    const key = job.payload?.communityReservationKey;
    if (typeof key !== 'string') continue;
    const owners = communityOwnersByKey.get(key) ?? [];
    owners.push(jobId);
    communityOwnersByKey.set(key, owners);
  }

  const usage = sectionRows(snapshot, 'usageReservations').map(row => {
    const owner = jobs.get(row.job_id);
    if (!owner) fail('usage-owner-missing-after-verification');
    return {
      kind: 'usage-reservation-history',
      identity: row.id,
      ownerJobId: row.job_id,
      state: row.status,
      bucket: row.bucket,
      dayUtc: row.day_utc,
      sourceRowJson: canonicalRow(row)
    };
  });

  const community = sectionRows(snapshot, 'communityActionReservations').map(row => {
    const owners = communityOwnersByKey.get(row.idempotency_key) ?? [];
    if (row.status !== 'released' && owners.length !== 1) {
      fail('community-owner-reconciliation-failed');
    }
    if (owners.length > 1) fail('community-owner-ambiguous');
    return {
      kind: 'community-action-reservation-history',
      identity: row.idempotency_key,
      ownerJobId: owners[0] ?? null,
      state: row.status,
      bucket: row.bucket,
      dayUtc: row.day_utc,
      sourceRowJson: canonicalRow(row)
    };
  });

  const records = [...usage, ...community].sort((a, b) =>
    a.kind.localeCompare(b.kind) || a.identity.localeCompare(b.identity));
  const identities = records.map(record => record.kind + ':' + record.identity);
  if (new Set(identities).size !== identities.length) fail('duplicate-history-identity');
  if (records.length !== verified.counts.usageReservations +
      verified.counts.communityActionReservations) fail('history-count-mismatch');

  const stateCounts = {};
  for (const record of records) {
    const key = record.kind + ':' + record.state;
    stateCounts[key] = (stateCounts[key] ?? 0) + 1;
  }

  return Object.freeze({
    status: 'reconciled-historical-only',
    dayUtc: verified.dayUtc,
    sourceFingerprint: verified.fingerprint,
    sourceCounts: Object.freeze({
      usageReservations: verified.counts.usageReservations,
      communityActionReservations: verified.counts.communityActionReservations
    }),
    stateCounts: Object.freeze(stateCounts),
    recordCount: records.length,
    createsAuthority: false,
    grantsAiAllowance: false,
    createsClaimableActions: false,
    records: Object.freeze(records.map(record => Object.freeze(record)))
  });
}
