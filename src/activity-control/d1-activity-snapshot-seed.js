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

const PUBLIC_ACTION_KINDS = new Set([
  'post', 'ordinary-comment', 'notification-reply', 'thread-participation',
  'follow-agent', 'comment', 'reply', 'thread', 'follow'
]);

function canonicalTimestamp(value, code, seededAtMs) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)) ||
      new Date(Date.parse(value)).toISOString() !== value ||
      Date.parse(value) > seededAtMs) {
    fail(code);
  }
  return value;
}

function readHeartbeatCounter(value, code) {
  if (value == null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      typeof value.heartbeatId !== 'string' ||
      !/^rusty-online-\d{17}$/u.test(value.heartbeatId) ||
      !Number.isSafeInteger(value.count) || value.count < 0 || value.count > 3) {
    fail(code);
  }
  return { heartbeatId: value.heartbeatId, count: value.count };
}

function laterTimestamp(current, candidate) {
  if (candidate === null) return current;
  return current === null || Date.parse(candidate) > Date.parse(current) ? candidate : current;
}

/**
 * Recover the D1-owned pacing timestamps and last-heartbeat comment cap from
 * the same complete snapshot. Submission start markers are used as a durable
 * lower bound if a Worker crashed before completeHeartbeat saved its summary.
 */
function deriveHeartbeatSeedState(snapshot, seededAt) {
  const seededAtMs = Date.parse(seededAt);
  const runtimeRows = sectionRows(snapshot, 'runtimeRecords');
  const stateRows = runtimeRows.filter(row => row.record_type === 'heartbeat_state');
  if (stateRows.length > 1 ||
      (stateRows.length === 1 && stateRows[0].record_id !== 'singleton')) {
    fail('heartbeat-state-identity-conflict');
  }

  let heartbeatCounts = [];
  let lastPublicActionAt = null;
  let lastPostAttemptAt = null;

  if (stateRows.length === 1) {
    const state = parsePayload(stateRows[0], 'heartbeat-state-payload-invalid');
    if (state.lastPublicWriteAt != null) {
      lastPublicActionAt = canonicalTimestamp(
        state.lastPublicWriteAt, 'heartbeat-state-last-public-write-invalid', seededAtMs
      );
    }
    if (state.lastPostAttemptAt != null) {
      lastPostAttemptAt = canonicalTimestamp(
        state.lastPostAttemptAt, 'heartbeat-state-last-post-attempt-invalid', seededAtMs
      );
    }

    const discussion = readHeartbeatCounter(
      state.commentActionsByHeartbeat, 'heartbeat-state-discussion-count-invalid'
    );
    const notification = readHeartbeatCounter(
      state.notificationReplyActionsByHeartbeat, 'heartbeat-state-notification-count-invalid'
    );
    const lane = state.lastCommentLane ?? null;
    if (lane === null) {
      if (discussion || notification) fail('heartbeat-state-comment-lane-missing');
    } else {
      if (!lane || typeof lane !== 'object' || Array.isArray(lane) ||
          !['discussion', 'notification'].includes(lane.lane) ||
          typeof lane.dayUtc !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/u.test(lane.dayUtc)) {
        fail('heartbeat-state-comment-lane-invalid');
      }
      const laneAt = canonicalTimestamp(lane.at, 'heartbeat-state-comment-lane-time-invalid', seededAtMs);
      if (laneAt.slice(0, 10) !== lane.dayUtc || lane.dayUtc > snapshot.dayUtc) {
        fail('heartbeat-state-comment-lane-day-invalid');
      }
      if (lane.dayUtc === snapshot.dayUtc) {
        const currentLane = lane.lane === 'notification' ? notification : discussion;
        const otherLane = lane.lane === 'notification' ? discussion : notification;
        if (!currentLane) fail('heartbeat-state-current-comment-counter-missing');
        let count = currentLane.count;
        if (otherLane?.heartbeatId === currentLane.heartbeatId) count += otherLane.count;
        if (count < 1 || count > 3) fail('heartbeat-state-comment-count-out-of-range');
        heartbeatCounts = [{ heartbeatId: currentLane.heartbeatId, commentReplyCount: count }];
      }
    }
  }

  const intents = new Map();
  for (const row of runtimeRows) {
    if (row.record_type !== 'action_intent') continue;
    const payload = parsePayload(row, 'action-intent-payload-invalid');
    if (intents.has(row.record_id) || !payload.intent ||
        typeof payload.intent.kind !== 'string' ||
        !PUBLIC_ACTION_KINDS.has(payload.intent.kind)) {
      fail('action-intent-identity-or-kind-invalid');
    }
    intents.set(row.record_id, payload.intent);
  }

  for (const row of runtimeRows) {
    if (row.record_type !== 'action_submission') continue;
    const submission = parsePayload(row, 'action-submission-payload-invalid');
    const intent = intents.get(row.record_id);
    if (!intent || submission.actionId !== row.record_id ||
        submission.state !== row.state ||
        !['prepared', 'started', 'receipt-saved', 'readback-saved'].includes(submission.state)) {
      fail('action-submission-owner-or-state-invalid');
    }
    if (submission.state === 'prepared') {
      if (submission.startedAt != null) fail('prepared-action-has-start-time');
      continue;
    }
    const startedAt = canonicalTimestamp(
      submission.startedAt, 'action-submission-start-time-invalid', seededAtMs
    );
    if (typeof intent.createdAt === 'string' &&
        Date.parse(intent.createdAt) > Date.parse(startedAt)) {
      fail('action-submission-start-predates-intent');
    }
    lastPublicActionAt = laterTimestamp(lastPublicActionAt, startedAt);
    if (intent.kind === 'post') {
      lastPostAttemptAt = laterTimestamp(lastPostAttemptAt, startedAt);
    }
  }

  return Object.freeze({
    heartbeatCounts: Object.freeze(heartbeatCounts.map(item => Object.freeze(item))),
    lastPublicActionAt,
    lastPostAttemptAt
  });
}

async function derivePublicActionUsageCounts(snapshot, dayUtc, repository) {
  const rows = sectionRows(snapshot, 'usageReservations');
  const settled = rows.filter(row =>
    row.day_utc === dayUtc &&
    ['ordinaryComments', 'notificationReplies'].includes(row.bucket) &&
    row.status === 'settled'
  );
  if (settled.some(row => row.actual === null)) {
    fail('public-usage-settlement-actual-missing');
  }

  const jobIds = [...new Set(settled.map(row => row.job_id))];
  const states = await repository.listPublicActionStatesForJobs(jobIds);
  if (!Array.isArray(states) || states.length !== jobIds.length) {
    fail('public-usage-settlement-lifecycle-incomplete');
  }
  const statesByJob = new Map(states.map(state => [state.jobId, state]));
  for (const row of settled) {
    const action = statesByJob.get(row.job_id);
    const resolution = action?.outcome?.resolution?.state;
    if (!action?.intent || action.intent.kind !==
        (row.bucket === 'ordinaryComments' ? 'ordinary-comment' : 'notification-reply') ||
        action.submission?.state !== 'readback-saved' ||
        action.submission.usageReservationId !== row.id ||
        !action.outcome || !['visible', 'not-visible'].includes(resolution) ||
        action.submission.resolutionState !== resolution) {
      fail('public-usage-settlement-lifecycle-incomplete');
    }
  }

  const ordinaryComments = settled.filter(row => row.bucket === 'ordinaryComments').length;
  const notificationReplies = settled.filter(row => row.bucket === 'notificationReplies').length;
  return Object.freeze({
    ordinaryComments,
    notificationReplies,
    commentReplyCommitted: ordinaryComments + notificationReplies
  });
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
  const heartbeatSeed = deriveHeartbeatSeedState(snapshot, seededAt);
  const publicActionUsageCounts = await derivePublicActionUsageCounts(snapshot, verification.dayUtc, repository);

  return Object.freeze({
    status: 'verified',
    dayUtc: verification.dayUtc,
    snapshotAt: verification.snapshotAt,
    fingerprint: verification.fingerprint,
    snapshotCounts: verification.counts,
    communitySeed,
    publicActionUsageCounts,
    ...heartbeatSeed
  });
}
