import { verifyD1ActivitySnapshot } from './d1-activity-snapshot.js';
import { readD1CommunityReservationSeed } from './d1-community-seed-adapter.js';

function fail(code) {
  throw new Error('d1-activity-snapshot-seed-' + code);
}

function sectionRows(snapshot, name) {
  const section = snapshot?.[name];
  if (!section || !Array.isArray(section.pages)) fail('section-unavailable:' + name);
  return section.pages.flatMap(page => page.rows);
}

function parsePayload(row, code) {
  if (typeof row?.payload_json !== 'string') fail(code);
  try {
    const value = JSON.parse(row.payload_json);
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(code);
    return value;
  } catch {
    fail(code);
  }
}

function makeSnapshotRepository(snapshot) {
  const runtimeRows = sectionRows(snapshot, 'runtimeRecords');
  const jobs = new Map();
  const intents = [];
  const submissions = new Map();
  const outcomes = new Map();

  for (const row of runtimeRows) {
    if (row.record_type === 'job') {
      const job = parsePayload(row, 'job-payload-invalid');
      if (typeof job.id !== 'string' || jobs.has(job.id)) fail('job-identity-duplicate-or-invalid');
      jobs.set(job.id, { row, job });
    } else if (row.record_type === 'action_intent') {
      intents.push({ row, record: parsePayload(row, 'intent-payload-invalid') });
    } else if (row.record_type === 'action_submission') {
      submissions.set(row.record_id, { row, record: parsePayload(row, 'submission-payload-invalid') });
    } else if (row.record_type === 'action_outcome') {
      outcomes.set(row.record_id, { row, record: parsePayload(row, 'outcome-payload-invalid') });
    }
  }

  function actionStatesFor(jobIds) {
    const states = [];
    for (const jobId of jobIds) {
      const candidates = intents.filter(item => item.row.parent_id === jobId);
      candidates.sort((a, b) =>
        Number(b.row.attempt_number ?? 0) - Number(a.row.attempt_number ?? 0) ||
        String(b.row.created_at).localeCompare(String(a.row.created_at)) ||
        String(b.row.record_id).localeCompare(String(a.row.record_id))
      );
      const selected = candidates[0];
      if (!selected) continue;
      const actionId = selected.row.record_id;
      const submission = submissions.get(actionId);
      const outcome = outcomes.get(actionId);
      const { _history, ...latestOutcome } = outcome?.record ?? {};
      states.push({
        jobId,
        intent: selected.record.intent ?? null,
        outcome: outcome ? latestOutcome : null,
        outcomeHistory: outcome && Array.isArray(_history) ? _history : [],
        submission: submission ? {
          ...submission.record,
          recordId: submission.row.record_id,
          parentId: submission.row.parent_id,
          recordIdempotencyKey: submission.row.idempotency_key,
          recordState: submission.row.state,
          recordCreatedAt: submission.row.created_at,
          recordUpdatedAt: submission.row.updated_at
        } : null
      });
    }
    return states;
  }

  return Object.freeze({
    async listCommunityActionReservations(dayUtc) {
      return sectionRows(snapshot, 'communityActionReservations')
        .filter(row => row.day_utc === dayUtc)
        .map(row => ({
          idempotencyKey: row.idempotency_key,
          dayUtc: row.day_utc,
          bucket: row.bucket,
          actionType: row.action_type,
          amount: row.amount,
          status: row.status,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          settledAt: row.settled_at ?? null
        }));
    },

    async listUnresolvedCommunityActionReservationOwnerCandidates() {
      const candidates = [];
      for (const reservation of sectionRows(snapshot, 'communityActionReservations')) {
        if (!['pending', 'uncertain'].includes(reservation.status)) continue;
        for (const { row, job } of jobs.values()) {
          if (job.payload?.communityReservationKey !== reservation.idempotency_key) continue;
          candidates.push({
            idempotency_key: reservation.idempotency_key,
            day_utc: reservation.day_utc,
            bucket: reservation.bucket,
            action_type: reservation.action_type,
            status: reservation.status,
            created_at: reservation.created_at,
            updated_at: reservation.updated_at,
            owner_job_id: row.record_id,
            owner_job_state: row.state,
            owner_created_at: row.created_at,
            owner_updated_at: row.updated_at
          });
        }
      }
      return candidates;
    },

    async listUnresolvedPublicActionUsageReservationOwnerCandidates() {
      const candidates = [];
      for (const reservation of sectionRows(snapshot, 'usageReservations')) {
        if (!['ordinaryComments', 'notificationReplies'].includes(reservation.bucket) ||
            !['pending', 'unknown'].includes(reservation.status)) continue;
        const owner = jobs.get(reservation.job_id);
        candidates.push({
          ...reservation,
          owner_state: owner?.row.state ?? null,
          owner_created_at: owner?.row.created_at ?? null,
          owner_updated_at: owner?.row.updated_at ?? null
        });
      }
      return candidates;
    },

    async listJobsByIds(ids) {
      return ids.flatMap(id => {
        const owner = jobs.get(id);
        return owner ? [owner.job] : [];
      });
    },

    async listPublicActionStatesForJobs(ids) {
      return actionStatesFor(ids);
    }
  });
}

/**
 * Derive community and public-action reservation seed evidence from one
 * complete, fingerprint-verified D1 snapshot. No D1 repository reads occur
 * after verification, so owner joins cannot straddle snapshot generations.
 *
 * This returns the reservation portion of the seed only. Authoritative public
 * post-count readback, heartbeat counts, action manifests and the independent
 * account-wide budget grant remain separate required inputs to seedDay().
 */
export async function buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt } = {}) {
  const verification = await verifyD1ActivitySnapshot(snapshot);
  if (typeof seededAt !== 'string' || !Number.isFinite(Date.parse(seededAt)) ||
      new Date(Date.parse(seededAt)).toISOString() !== seededAt ||
      seededAt.slice(0, 10) !== verification.dayUtc ||
      Date.parse(seededAt) < Date.parse(verification.snapshotAt)) {
    fail('seed-time-invalid');
  }

  const repository = makeSnapshotRepository(snapshot);
  const communitySeed = await readD1CommunityReservationSeed({
    repository,
    dayUtc: verification.dayUtc,
    seededAt
  });

  return Object.freeze({
    status: 'verified',
    dayUtc: verification.dayUtc,
    snapshotAt: verification.snapshotAt,
    fingerprint: verification.fingerprint,
    snapshotCounts: verification.counts,
    communitySeed
  });
}
