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

function heartbeatIdMatchesDay(heartbeatId, dayUtc) {
  if (typeof heartbeatId !== 'string' || !heartbeatId.startsWith('rusty-online-')) return false;
  const digits = heartbeatId.slice('rusty-online-'.length);
  if (digits.length !== 17 ||
      [...digits].some(character => character < '0' || character > '9')) return false;
  const heartbeatDay = digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6, 8);
  const parsed = Date.parse(heartbeatDay + 'T00:00:00.000Z');
  return Number.isFinite(parsed) &&
    new Date(parsed).toISOString().slice(0, 10) === heartbeatDay &&
    heartbeatDay === dayUtc;
}

function deriveHeartbeatSeedState(snapshot, seededAt) {
  const seededAtMs = Date.parse(seededAt);
  const runtimeRows = sectionRows(snapshot, 'runtimeRecords');
  const stateRows = runtimeRows.filter(row => row.record_type === 'heartbeat_state');
  if (stateRows.length > 1 ||
      (stateRows.length === 1 && stateRows[0].record_id !== 'singleton')) {
    fail('heartbeat-state-identity-conflict');
  }

  let stateHeartbeatCounts = [];
  let lastPublicActionAt = null;
  let lastPostAttemptAt = null;
  let submittedPostAttempts = 0;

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
        if (!heartbeatIdMatchesDay(currentLane.heartbeatId, lane.dayUtc)) {
          fail('heartbeat-state-comment-counter-day-mismatch');
        }
        stateHeartbeatCounts = [{ heartbeatId: currentLane.heartbeatId, commentReplyCount: count }];
      }
    }
  }

  const intents = new Map();
  const jobs = new Map();
  const submissions = new Map();
  for (const row of runtimeRows) {
    if (row.record_type === 'job') {
      const payload = parsePayload(row, 'heartbeat-count-job-payload-invalid');
      jobs.set(row.record_id, payload);
    } else if (row.record_type === 'action_intent') {
      const payload = parsePayload(row, 'action-intent-payload-invalid');
      if (intents.has(row.record_id) || !payload.intent ||
          typeof payload.intent.kind !== 'string' ||
          !PUBLIC_ACTION_KINDS.has(payload.intent.kind)) {
        fail('action-intent-identity-or-kind-invalid');
      }
      intents.set(row.record_id, payload.intent);
    }
  }

  const heartbeatCountMap = new Map();
  const heartbeatCountIssues = [];
  const submissionActionIds = new Set();
  const addAttempt = (heartbeatId, actionId, jobId, source) => {
    if (!heartbeatIdMatchesDay(heartbeatId, snapshot.dayUtc)) {
      heartbeatCountIssues.push(Object.freeze({
        reason: 'public-comment-attempt-heartbeat-id-missing-or-invalid',
        ...(actionId ? { actionId } : {}),
        ...(jobId ? { jobId } : {}),
        source
      }));
      return;
    }
    const count = (heartbeatCountMap.get(heartbeatId) ?? 0) + 1;
    if (count > 3) fail('heartbeat-comment-count-out-of-range');
    heartbeatCountMap.set(heartbeatId, count);
  };

  for (const row of runtimeRows) {
    if (row.record_type !== 'action_submission') continue;
    const submission = parsePayload(row, 'action-submission-payload-invalid');
    const intent = intents.get(row.record_id);
    if (!intent || submission.actionId !== row.record_id ||
        submission.state !== row.state ||
        !['prepared', 'started', 'receipt-saved', 'readback-saved'].includes(submission.state)) {
      fail('action-submission-owner-or-state-invalid');
    }
    submissions.set(row.record_id, submission);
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
      if (startedAt.slice(0, 10) === snapshot.dayUtc) submittedPostAttempts += 1;
    }
    if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(intent.kind) &&
        startedAt.slice(0, 10) === snapshot.dayUtc) {
      addAttempt(submission.heartbeatId, row.record_id, null, 'action-submission');
      submissionActionIds.add(row.record_id);
    }
  }

  const communityReservationRows = sectionRows(snapshot, 'communityActionReservations');
  const threadReservationJobIds = new Set();
  const activeThreadReservationsByJob = new Map();
  for (const row of communityReservationRows) {
    if (row.day_utc !== snapshot.dayUtc || row.action_type !== 'ordinary_comment') continue;
    if (typeof row.job_id === 'string') threadReservationJobIds.add(row.job_id);
    if (row.status === 'released') continue;
    const jobId = row.job_id;
    if (typeof jobId !== 'string' || !jobId.trim()) {
      heartbeatCountIssues.push(Object.freeze({
        reason: 'thread-reservation-owner-job-missing',
        source: 'community-reservation'
      }));
      continue;
    }
    if (submissionActionIds.has(jobId)) continue;
    const activeCount = (activeThreadReservationsByJob.get(jobId) ?? 0) + 1;
    activeThreadReservationsByJob.set(jobId, activeCount);
    if (activeCount > 1) {
      heartbeatCountIssues.push(Object.freeze({
        reason: 'multiple-live-thread-reservations-for-job',
        jobId,
        source: 'community-reservation'
      }));
      continue;
    }
    const ownerJob = jobs.get(jobId);
    if (!ownerJob || ownerJob.kind !== 'thread-participation') {
      heartbeatCountIssues.push(Object.freeze({
        reason: 'thread-reservation-owner-kind-mismatch',
        jobId,
        source: 'community-reservation'
      }));
      continue;
    }
    addAttempt(ownerJob.payload?.lastAttemptHeartbeatId, null, jobId, 'community-reservation');
  }

  for (const [actionId, intent] of intents) {
    if (intent.kind !== 'thread-participation' || submissions.has(actionId) ||
        threadReservationJobIds.has(actionId) || typeof intent.createdAt !== 'string') continue;
    const createdAt = Date.parse(intent.createdAt);
    if (!Number.isFinite(createdAt) || new Date(createdAt).toISOString().slice(0, 10) !== snapshot.dayUtc) continue;
    const ownerJob = jobs.get(actionId);
    addAttempt(ownerJob?.payload?.lastAttemptHeartbeatId, actionId, actionId, 'legacy-thread-action');
  }

  for (const stateCount of stateHeartbeatCounts) {
    const markerCount = heartbeatCountMap.get(stateCount.heartbeatId) ?? 0;
    if (markerCount < stateCount.commentReplyCount) {
      heartbeatCountIssues.push(Object.freeze({
        reason: 'heartbeat-state-count-exceeds-durable-action-markers',
        heartbeatId: stateCount.heartbeatId,
        stateCount: stateCount.commentReplyCount,
        markerCount
      }));
    }
    heartbeatCountMap.set(
      stateCount.heartbeatId,
      Math.max(markerCount, stateCount.commentReplyCount)
    );
  }

  if (heartbeatCountMap.size > 48) fail('heartbeat-comment-count-window-overflow');
  const heartbeatCounts = [...heartbeatCountMap]
    .map(([heartbeatId, commentReplyCount]) => Object.freeze({ heartbeatId, commentReplyCount }))
    .sort((a, b) => a.heartbeatId.localeCompare(b.heartbeatId));
  const heartbeatCountInventoryIssues = Object.freeze(heartbeatCountIssues);
  return Object.freeze({
    heartbeatCounts: Object.freeze(heartbeatCounts),
    heartbeatCountInventoryStatus: heartbeatCountInventoryIssues.length === 0 ? 'complete' : 'incomplete',
    heartbeatCountInventoryIssues,
    lastPublicActionAt,
    lastPostAttemptAt,
    submittedPostAttempts
  });
}

function readReservationChain(row) {
  if (typeof row.chain_json !== 'string' || row.chain_json.length > 512) {
    fail('public-usage-reservation-chain-invalid');
  }
  let chain;
  try { chain = JSON.parse(row.chain_json); } catch { fail('public-usage-reservation-chain-invalid'); }
  if (!Array.isArray(chain) || chain.some(value => typeof value !== 'string')) {
    fail('public-usage-reservation-chain-invalid');
  }
  return chain;
}

function deriveSharedCommentReplyBudgetCounts(snapshot, dayUtc) {
  let sharedCommitted = 0;
  let sharedUsed = 0;
  let sharedPending = 0;
  let sharedUncertain = 0;
  for (const row of sectionRows(snapshot, 'usageReservations')) {
    if (row.day_utc !== dayUtc) continue;
    const chain = readReservationChain(row);
    const publicLeaf = ['ordinaryComments', 'notificationReplies'].includes(row.bucket);
    const sharedRoot = row.bucket === 'commentReplyAttempts';
    if (publicLeaf) {
      if (JSON.stringify(chain) !== JSON.stringify([row.bucket, 'commentReplyAttempts'])) {
        fail('public-usage-reservation-chain-invalid');
      }
    } else if (sharedRoot) {
      if (JSON.stringify(chain) !== JSON.stringify(['commentReplyAttempts'])) {
        fail('public-usage-reservation-chain-invalid');
      }
    } else if (chain.includes('commentReplyAttempts')) {
      fail('public-usage-reservation-bucket-unrecognised');
    } else {
      continue;
    }
    let committed = 0;
    let used = 0;
    let pending = 0;
    let uncertain = 0;
    if (row.status === 'settled') {
      if (!Number.isSafeInteger(row.actual) || row.actual < 0) {
        fail('public-usage-settlement-actual-invalid');
      }
      committed = row.actual;
      used = row.actual;
    } else if (row.status === 'pending' || row.status === 'unknown') {
      if (!Number.isSafeInteger(row.estimate) || row.estimate < 0) {
        fail('public-usage-reservation-estimate-invalid');
      }
      committed = row.estimate;
      if (row.status === 'pending') pending = row.estimate;
      else uncertain = row.estimate;
    }
    sharedCommitted += committed;
    sharedUsed += used;
    sharedPending += pending;
    sharedUncertain += uncertain;
    if (![sharedCommitted, sharedUsed, sharedPending, sharedUncertain].every(Number.isSafeInteger) ||
        sharedCommitted > 50) fail('shared-comment-reply-budget-overflow');
  }

  let joinedCommitted = 0;
  let joinedUsed = 0;
  let joinedPending = 0;
  let joinedUncertain = 0;
  for (const row of sectionRows(snapshot, 'communityActionReservations')) {
    if (row.day_utc !== dayUtc || row.bucket !== 'ordinary_comment') continue;
    if (!['settled', 'pending', 'uncertain'].includes(row.status)) continue;
    if (!Number.isSafeInteger(row.amount) || row.amount < 0) {
      fail('joined-comment-reply-reservation-amount-invalid');
    }
    joinedCommitted += row.amount;
    if (row.status === 'settled') joinedUsed += row.amount;
    if (row.status === 'pending') joinedPending += row.amount;
    if (row.status === 'uncertain') joinedUncertain += row.amount;
    if (![joinedCommitted, joinedUsed, joinedPending, joinedUncertain].every(Number.isSafeInteger) ||
        joinedCommitted > 50) fail('joined-comment-reply-budget-overflow');
  }

  const committed = sharedCommitted + joinedCommitted;
  if (!Number.isSafeInteger(committed) || committed > 50) {
    fail('combined-comment-reply-budget-overflow');
  }
  return Object.freeze({
    sharedCommitted, sharedUsed, sharedPending, sharedUncertain,
    joinedCommitted, joinedUsed, joinedPending, joinedUncertain,
    committed
  });
}

function derivePublicActionInventory(snapshot) {
  const rows = sectionRows(snapshot, 'runtimeRecords');
  const jobs = new Map();
  const intents = new Map();
  const submissions = new Map();
  const outcomes = new Map();

  for (const row of rows) {
    if (row.record_type === 'job') {
      const job = parsePayload(row, 'public-action-job-payload-invalid');
      if (job.id !== row.record_id || jobs.has(job.id)) fail('public-action-job-identity-invalid');
      jobs.set(job.id, { row, job });
    } else if (row.record_type === 'action_intent') {
      const payload = parsePayload(row, 'action-intent-payload-invalid');
      if (intents.has(row.record_id) || !payload.intent ||
          payload.intent.id !== row.record_id ||
          typeof payload.jobId !== 'string' ||
          payload.jobId !== row.parent_id ||
          !PUBLIC_ACTION_KINDS.has(payload.intent.kind)) {
        fail('action-intent-identity-or-kind-invalid');
      }
      intents.set(row.record_id, { row, intent: payload.intent, jobId: payload.jobId });
    } else if (row.record_type === 'action_submission') {
      if (submissions.has(row.record_id)) fail('action-submission-identity-duplicate');
      submissions.set(row.record_id, { row, submission: parsePayload(row, 'action-submission-payload-invalid') });
    } else if (row.record_type === 'action_outcome') {
      if (outcomes.has(row.record_id)) fail('action-outcome-identity-duplicate');
      outcomes.set(row.record_id, { row, outcome: parsePayload(row, 'action-outcome-payload-invalid') });
    }
  }

  const visibleProof = outcome =>
    outcome?.resolution?.state === 'visible' &&
    (outcome.publicReadbackEvidence?.visible === true ||
      outcome.publicReadback?.visible === true);
  const notVisibleProof = outcome =>
    outcome?.resolution?.state === 'not-visible' &&
    outcome.publicReadback === 'not-visible' &&
    (outcome.publicReadbackEvidence?.available === true &&
      outcome.publicReadbackEvidence?.visible === false ||
      outcome.publicReadbackEvidence?.available === false &&
      ['submission-receipt-confirms-not-sent',
        'submission-receipt-confirms-platform-rejection',
        'public-actions-disabled-before-network'].includes(outcome.publicReadbackEvidence?.evidence));

  let pending = 0;
  let unknown = 0;
  for (const [actionId, { row: intentRow, intent, jobId }] of intents) {
    const owner = jobs.get(jobId);
    if (!owner || owner.job.kind !== intent.kind ||
        owner.job.idempotencyKey !== intent.idempotencyKey ||
        owner.job.sourceId !== intent.sourceId) {
      fail('action-intent-owner-mismatch');
    }

    const entry = submissions.get(actionId);
    const outcomeEntry = outcomes.get(actionId);
    const outcome = outcomeEntry?.outcome ?? null;
    if (!entry) {
      if (!outcome) {
        pending += 1;
        continue;
      }
      const legacyVisibleThread = owner.job.kind === 'thread-participation' &&
        owner.job.state === 'completed' && visibleProof(outcome);
      if (legacyVisibleThread) continue;
      fail('action-outcome-without-valid-submission');
    }

    const { row: submissionRow, submission } = entry;
    if (submission.actionId !== actionId ||
        submission.jobId !== jobId ||
        submission.idempotencyKey !== intent.idempotencyKey ||
        submission.state !== submissionRow.state ||
        submissionRow.parent_id !== jobId ||
        !['prepared', 'started', 'receipt-saved', 'readback-saved'].includes(submission.state)) {
      fail('action-submission-owner-or-state-invalid');
    }
    if (submission.state === 'prepared') {
      if (submission.startedAt != null || outcomeEntry) fail('prepared-action-lifecycle-invalid');
      pending += 1;
    } else if (submission.state === 'started' || submission.state === 'receipt-saved') {
      unknown += 1;
    } else if (!outcome ||
        !['visible', 'not-visible'].includes(outcome.resolution?.state) ||
        submission.resolutionState !== outcome.resolution.state ||
        !(visibleProof(outcome) || notVisibleProof(outcome))) {
      unknown += 1;
    }
  }

  for (const actionId of submissions.keys()) {
    if (!intents.has(actionId)) fail('action-submission-without-intent');
  }
  for (const actionId of outcomes.keys()) {
    if (!intents.has(actionId)) fail('action-outcome-without-intent');
  }
  return Object.freeze({ pending, unknown });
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
 * Derive D1-owned Activity-Control seed evidence from one complete,
 * fingerprint-verified snapshot. All joins are performed against the pinned
 * snapshot; no D1 repository reads occur after verification.
 *
 * The composed seed arguments remain non-authorising until the independent
 * budget grant is verified and the separately governed manifest import is
 * complete. The production state machine's budget verifier remains closed.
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
  const publicActionUsageCounts = deriveSharedCommentReplyBudgetCounts(snapshot, verification.dayUtc);
  const publicActionInventory = derivePublicActionInventory(snapshot);

  return Object.freeze({
    status: 'verified',
    dayUtc: verification.dayUtc,
    snapshotAt: verification.snapshotAt,
    fingerprint: verification.fingerprint,
    snapshotCounts: verification.counts,
    communitySeed,
    publicActionUsageCounts,
    publicActionInventory,
    ...heartbeatSeed
  });
}


const RUSTY_PUBLIC_PROFILE_URL = 'https://www.moltbook.com/u/rustybollocks';
const PUBLIC_PROFILE_READBACK_SOURCES = new Set([
  'anonymous-rendered-public-profile-posts-tab-and-api',
  'rendered-public-profile-posts-tab-and-api'
]);

function validatePublicPostCountReadback(readback, dayUtc, snapshotAt, seededAt) {
  if (readback == null) return null;
  if (!readback || typeof readback !== 'object' || Array.isArray(readback) ||
      readback.status !== 'verified' ||
      readback.source !== 'moltbook-public-profile-feed' ||
      readback.profileUrl !== RUSTY_PUBLIC_PROFILE_URL ||
      readback.dayUtc !== dayUtc ||
      readback.profileListed !== true ||
      readback.renderedListed !== true ||
      readback.complete !== true ||
      readback.paginationComplete !== true ||
      !PUBLIC_PROFILE_READBACK_SOURCES.has(readback.profileReadbackSource) ||
      !Array.isArray(readback.posts)) {
    fail('public-post-count-readback-incomplete');
  }
  const observedAtMs = Date.parse(readback.observedAt);
  if (typeof readback.observedAt !== 'string' ||
      !Number.isFinite(observedAtMs) ||
      new Date(observedAtMs).toISOString() !== readback.observedAt ||
      readback.observedAt.slice(0, 10) !== dayUtc ||
      observedAtMs < Date.parse(snapshotAt) || observedAtMs > Date.parse(seededAt)) {
    fail('public-post-count-readback-time-invalid');
  }
  if (Date.parse(seededAt) - observedAtMs > 90 * 60 * 1000) {
    fail('public-post-count-readback-stale');
  }

  const seen = new Set();
  let count = 0;
  for (const post of readback.posts) {
    if (!post || typeof post !== 'object' || Array.isArray(post) ||
        typeof post.id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/u.test(post.id) ||
        seen.has(post.id) || typeof post.createdAt !== 'string' ||
        !Number.isFinite(Date.parse(post.createdAt)) ||
        new Date(Date.parse(post.createdAt)).toISOString() !== post.createdAt ||
        Date.parse(post.createdAt) > observedAtMs) {
      fail('public-post-count-readback-post-invalid');
    }
    seen.add(post.id);
    if (post.createdAt.slice(0, 10) === dayUtc) count += 1;
  }
  if (count > 5 ||
      (readback.count !== undefined && readback.count !== count)) {
    fail('public-post-count-readback-count-mismatch');
  }
  return Object.freeze({
    source: readback.source,
    profileUrl: readback.profileUrl,
    profileReadbackSource: readback.profileReadbackSource,
    dayUtc,
    observedAt: readback.observedAt,
    count,
    postIds: Object.freeze(readback.posts
      .filter(post => post.createdAt.slice(0, 10) === dayUtc)
      .map(post => post.id).sort())
  });
}

/**
 * Compose the D1-owned portion of seedDay from exactly one verified snapshot.
 * The independent account-wide DO budget grant and verified action manifests
 * are intentionally not fabricated here.
 */
export async function buildD1ActivitySeedFromVerifiedSnapshot({ snapshot, seededAt, publicPostCountReadback = null } = {}) {
  const source = await buildD1CommunitySeedFromVerifiedSnapshot({ snapshot, seededAt });
  if (Date.parse(seededAt) - Date.parse(source.snapshotAt) > 90 * 60 * 1000) {
    fail('d1-activity-snapshot-stale');
  }
  const heartbeatStateRow = sectionRows(snapshot, 'runtimeRecords')
    .find(row => row.record_type === 'heartbeat_state' && row.record_id === 'singleton');
  const heartbeatState = heartbeatStateRow
    ? parsePayload(heartbeatStateRow, 'heartbeat-state-payload-invalid')
    : null;
  // D1's postCountByUtcDate is a count of started submission markers, not
  // proof that posts are publicly visible. Keep it as a diagnostic lower-bound
  // and require a separate complete public-profile feed readback for seedDay.
  const postCountStatus = heartbeatState?.postCountReadbackStatusByUtcDate?.[source.dayUtc] ?? 'unavailable';
  const rawSubmittedPostAttempts = heartbeatState?.postCountByUtcDate?.[source.dayUtc] ?? null;
  if (rawSubmittedPostAttempts !== null &&
      (!Number.isSafeInteger(rawSubmittedPostAttempts) || rawSubmittedPostAttempts < 0 || rawSubmittedPostAttempts > 5)) {
    fail('d1-submitted-post-attempt-count-invalid');
  }
  if (!['available', 'unavailable'].includes(postCountStatus)) {
    fail('d1-submitted-post-attempt-status-invalid');
  }
  if (postCountStatus === 'available' && rawSubmittedPostAttempts === null) {
    fail('d1-submitted-post-attempt-count-missing');
  }
  const submissionMarkerPostAttempts = source.submittedPostAttempts;
  if (!Number.isSafeInteger(submissionMarkerPostAttempts) ||
      submissionMarkerPostAttempts < 0 || submissionMarkerPostAttempts > 5) {
    fail('d1-submitted-post-attempt-marker-count-invalid');
  }
  const d1SubmittedPostAttemptsCount = Math.max(
    rawSubmittedPostAttempts ?? 0, submissionMarkerPostAttempts
  );
  if (d1SubmittedPostAttemptsCount > 5) fail('d1-submitted-post-attempt-count-invalid');
  const publicPostEvidence = validatePublicPostCountReadback(
    publicPostCountReadback, source.dayUtc, source.snapshotAt, seededAt
  );
  const postCountReadbackVerified = publicPostEvidence !== null;
  const d1SubmittedPostAttempts = Object.freeze({
    status: rawSubmittedPostAttempts !== null
      ? 'available'
      : submissionMarkerPostAttempts > 0 ? 'derived-from-submission-markers' : 'unavailable',
    count: d1SubmittedPostAttemptsCount,
    persistedCount: rawSubmittedPostAttempts,
    submissionMarkerCount: submissionMarkerPostAttempts,
    source: 'd1-started-public-submission-markers'
  });
  const dailyCounts = Object.freeze({
    verified: true,
    postCountReadbackVerified,
    commentReplyCommitted: source.publicActionUsageCounts.sharedCommitted,
    joinedCommentCommitted: source.publicActionUsageCounts.joinedCommitted,
    postsCommitted: Math.max(publicPostEvidence?.count ?? 0, d1SubmittedPostAttempts.count),
    followCommitted: source.communitySeed.followCommitted
  });
  const unresolvedSharedUsage = source.publicActionUsageCounts.sharedPending > 0 ||
    source.publicActionUsageCounts.sharedUncertain > 0;
  const publicActionUsageReservationOwnerInventoryStatus = unresolvedSharedUsage
    ? 'blocked'
    : source.communitySeed.publicActionUsageReservationOwnerInventoryStatus;
  const publicActionUsageReservationOwnerInventoryIssues = Object.freeze([
    ...source.communitySeed.publicActionUsageReservationOwnerInventoryIssues,
    ...(unresolvedSharedUsage ? [Object.freeze({
      reason: 'shared-comment-reply-reservation-unresolved',
      pending: source.publicActionUsageCounts.sharedPending,
      uncertain: source.publicActionUsageCounts.sharedUncertain
    })] : [])
  ]);
  const snapshotImport = publicPostEvidence === null ? null : Object.freeze({
    snapshotAt: source.snapshotAt,
    fingerprint: source.fingerprint,
    sectionCounts: source.snapshotCounts,
    sourceRowCount: Object.values(source.snapshotCounts).reduce((sum, count) => sum + count, 0),
    publicPostCountReadback: publicPostEvidence,
    d1SubmittedPostAttempts
  });
  const seedArguments = Object.freeze({
    dayUtc: source.dayUtc,
    fingerprint: source.fingerprint,
    seededAt,
    snapshotImport,
    manifests: Object.freeze([]),
    dailyCounts,
    heartbeatCounts: source.heartbeatCounts,
    heartbeatCountInventoryStatus: source.heartbeatCountInventoryStatus,
    heartbeatCountInventoryIssues: source.heartbeatCountInventoryIssues,
    pendingPublicActions: source.publicActionInventory.pending,
    unknownPublicActions: source.publicActionInventory.unknown,
    pendingCommunityReservations: source.communitySeed.pendingCommunityReservations,
    uncertainCommunityReservations: source.communitySeed.uncertainCommunityReservations,
    publicActionUsageReservationOwnerInventoryStatus,
    pendingPublicActionUsageReservationOwners:
      source.communitySeed.pendingPublicActionUsageReservationOwners,
    unknownPublicActionUsageReservationOwners:
      source.communitySeed.unknownPublicActionUsageReservationOwners,
    publicActionUsageReservationOwnerInventoryIssues,
    communityReservations: source.communitySeed.communityReservations,
    lastPublicActionAt: source.lastPublicActionAt,
    lastPostAttemptAt: source.lastPostAttemptAt
  });
  const sourceReady = postCountReadbackVerified &&
    source.heartbeatCountInventoryStatus === 'complete' &&
    source.heartbeatCountInventoryIssues.length === 0 &&
    source.publicActionUsageCounts.sharedPending === 0 &&
    source.publicActionUsageCounts.sharedUncertain === 0 &&
    source.publicActionInventory.pending === 0 &&
    source.publicActionInventory.unknown === 0 &&
    source.communitySeed.pendingCommunityReservations === 0 &&
    source.communitySeed.uncertainCommunityReservations === 0 &&
    publicActionUsageReservationOwnerInventoryStatus === 'complete' &&
    source.communitySeed.pendingPublicActionUsageReservationOwners.length === 0 &&
    source.communitySeed.unknownPublicActionUsageReservationOwners.length === 0 &&
    source.communitySeed.publicActionUsageReservationOwnerInventoryIssues.length === 0 &&
    source.communitySeed.communityReservationOwnerInventoryStatus === 'complete' &&
    source.communitySeed.communityReservationOwnerInventoryIssues.length === 0;
  return Object.freeze({
    ...source,
    dailyCounts,
    seedArguments,
    sourceReady,
    d1SubmittedPostAttempts,
    publicPostCountReadback: publicPostEvidence,
    manifestImportStatus: 'withheld-until-d1-fence-and-runtime-parity',
    requiredExternalInputs: Object.freeze([
      ...(!postCountReadbackVerified ? ['authoritative-moltbook-public-profile-post-count-readback'] : []),
      'reviewed-activity-manifest-batch-or-explicit-empty-inventory',
      'independent-account-wide-durable-object-budget-grant'
    ])
  });
}
