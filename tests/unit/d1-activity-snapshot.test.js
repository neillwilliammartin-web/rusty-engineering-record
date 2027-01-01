import test from 'node:test';
import assert from 'node:assert/strict';
import {
  D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES,
  fingerprintD1ActivitySnapshot,
  verifyD1ActivitySnapshot
} from '../../src/activity-control/d1-activity-snapshot.js';

const dayUtc = '2027-01-01';
const at = '2027-01-01T12:00:00.000Z';
const empty = () => ({
  complete: true,
  rowCount: 0,
  sourceCount: 0,
  pages: [{ cursor: null, nextCursor: null, rowCount: 0, rows: [] }]
});
const page = rows => ({
  complete: true,
  rowCount: rows.length,
  sourceCount: rows.length,
  pages: [{ cursor: null, nextCursor: null, rowCount: rows.length, rows }]
});

function runtimeRecord(record_type, record_id, payload = {}, metadata = {}) {
  return {
    record_type, record_id, idempotency_key: null, parent_id: null,
    secondary_key: null, tertiary_key: null, attempt_number: null,
    state: 'active', priority: null, scheduled_at: null, next_attempt_at: null,
    day_utc: dayUtc, bucket: null, amount: null,
    created_at: at, updated_at: at, payload_json: JSON.stringify(payload),
    ...metadata
  };
}

function baseSnapshot() {
  const generations = [
    'joined-discussion', 'joined-conversation',
    'muted-discussion', 'discussion-candidate'
  ].map(kind => ({ kind, generation: 0 }));
  const snapshot = {
    version: 1,
    dayUtc,
    snapshotAt: at,
    recordTypeInventory: Object.fromEntries(
      D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type => [type, 0])
    ),
    runtimeRecords: empty(),
    usageReservations: empty(),
    communityActionReservations: empty(),
    researchRecords: empty(),
    researchSchedules: empty(),
    learningRecords: empty(),
    researchScanCursors: empty(),
    researchHistoryGenerations: page(generations)
  };
  return snapshot;
}

async function seal(snapshot) {
  snapshot.fingerprint = await fingerprintD1ActivitySnapshot(snapshot);
  return snapshot;
}

function addRuntime(snapshot, rows) {
  snapshot.runtimeRecords = page(rows);
  snapshot.recordTypeInventory = Object.fromEntries(
    D1_ACTIVITY_SNAPSHOT_REQUIRED_RUNTIME_RECORD_TYPES.map(type =>
      [type, rows.filter(row => row.record_type === type).length])
  );
  return snapshot;
}

test('accepts a complete, empty, fingerprinted fixture snapshot', async () => {
  const result = await verifyD1ActivitySnapshot(await seal(baseSnapshot()));
  assert.equal(result.status, 'verified');
  assert.equal(result.dayUtc, dayUtc);
  assert.equal(result.counts.runtimeRecords, 0);
  assert.equal(result.counts.researchHistoryGenerations, 4);
  assert.match(result.fingerprint, /^[a-f0-9]{64}$/u);
});

test('rejects a missing source ledger section', async () => {
  const snapshot = await seal(baseSnapshot());
  delete snapshot.learningRecords;
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /section-missing:learningRecords/u);
});

test('rejects a pagination chain that stops before its final page', async () => {
  const snapshot = baseSnapshot();
  snapshot.runtimeRecords = {
    complete: true, rowCount: 0, sourceCount: 0,
    pages: [
      { cursor: null, nextCursor: 'next-page', rowCount: 0, rows: [] },
      { cursor: 'next-page', nextCursor: 'unfetched-page', rowCount: 0, rows: [] }
    ]
  };
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /page-chain-truncated:runtimeRecords/u);
});

test('rejects a page row count that disagrees with its rows', async () => {
  const snapshot = baseSnapshot();
  snapshot.runtimeRecords = {
    complete: true, rowCount: 1, sourceCount: 1,
    pages: [{ cursor: null, nextCursor: null, rowCount: 0, rows: [runtimeRecord('job', 'j1')] }]
  };
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /page-invalid:runtimeRecords/u);
});

test('allows the same record id under different D1 record types', async () => {
  const snapshot = addRuntime(baseSnapshot(), [
    runtimeRecord('job', 'shared-id'),
    runtimeRecord('notification', 'shared-id')
  ]);
  const result = await verifyD1ActivitySnapshot(await seal(snapshot));
  assert.equal(result.status, 'verified');
  assert.equal(result.counts.runtimeRecords, 2);
});

test('rejects duplicate runtime identities even when the page count matches', async () => {
  const row = runtimeRecord('job', 'j1');
  const snapshot = addRuntime(baseSnapshot(), [row, { ...row }]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /duplicate-or-invalid-row-identity:runtimeRecords/u);
});

test('rejects a usage reservation whose owning job is absent', async () => {
  const snapshot = baseSnapshot();
  snapshot.usageReservations = page([{
    id: 'ai-reservation-1', bucket: 'aiCommunityWriting',
    chain_json: '["aiCommunityWriting"]', estimate: 37, actual: null,
    job_id: 'missing-job', day_utc: dayUtc, status: 'pending',
    created_at: at, updated_at: at, usage_source: null
  }]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /usage-reservation-owner-orphan/u);
});

test('rejects an orphaned public-action submission', async () => {
  const snapshot = addRuntime(baseSnapshot(), [
    runtimeRecord('job', 'job-1', { id: 'job-1', kind: 'ordinary-comment', payload: {} }),
    runtimeRecord('action_submission', 'job-1', { state: 'prepared' })
  ]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /action-submission-intent-orphan/u);
});

test('rejects a notification linked to a missing reply job', async () => {
  const snapshot = addRuntime(baseSnapshot(), [
    runtimeRecord('notification', 'notification-1', { replyJobId: 'missing-reply-job' })
  ]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /notification-reply-job-orphan/u);
});

test('rejects a community reservation without exactly one owner job', async () => {
  const snapshot = addRuntime(baseSnapshot(), [
    runtimeRecord('job', 'job-1', {
      id: 'job-1', kind: 'thread-participation',
      payload: { unrelatedField: true }
    })
  ]);
  snapshot.communityActionReservations = page([{
    idempotency_key: 'community-key-1', day_utc: dayUtc,
    bucket: 'ordinary_comment', action_type: 'thread-participation',
    amount: 1, status: 'pending', created_at: at, updated_at: at, settled_at: null
  }]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /community-reservation-owner-orphan/u);
});

test('rejects incomplete research scan cursor and missing generation state', async () => {
  const snapshot = baseSnapshot();
  snapshot.researchScanCursors = page([{
    cursor_id: 'joined-conversation', scan_type: 'joined-conversation',
    version: 1, status: 'scanning', claim_token: 'claim-1',
    claim_expires_at: null, state_json: '{}', created_at: at, updated_at: at
  }]);
  snapshot.researchHistoryGenerations = page([
    { kind: 'joined-discussion', generation: 0 }
  ]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /research-scan-cursor-claim-invalid/u);
});

test('accepts matching job, public-action and community-reservation ownership', async () => {
  const rows = [
    runtimeRecord('job', 'comment-job', {
      id: 'comment-job', kind: 'ordinary-comment', idempotencyKey: 'comment-key',
      sourceId: 'comment-source', payload: {}
    }),
    runtimeRecord('action_intent', 'comment-job', {
      intent: {
        id: 'comment-job', idempotencyKey: 'comment-key',
        kind: 'ordinary-comment', sourceId: 'comment-source', workProfile: 'a'
      },
      jobId: 'comment-job', attemptNumber: 1
    }, {
      idempotency_key: 'comment-key', parent_id: 'comment-job', attempt_number: 1
    }),
    runtimeRecord('action_submission', 'comment-job', {
      actionId: 'comment-job', jobId: 'comment-job', idempotencyKey: 'comment-key',
      state: 'prepared', preparedAt: at, startedAt: null, receipt: null,
      usageReservationId: 'usage-1', resolutionState: null, completedAt: null
    }, {
      idempotency_key: 'comment-key', parent_id: 'comment-job', state: 'prepared'
    }),
    runtimeRecord('job', 'thread-job', {
      id: 'thread-job', kind: 'thread-participation', idempotencyKey: 'thread-key',
      sourceId: 'thread-source', payload: { communityReservationKey: 'community-key' }
    }),
    runtimeRecord('action_intent', 'thread-job', {
      intent: {
        id: 'thread-job', idempotencyKey: 'thread-key',
        kind: 'thread-participation', sourceId: 'thread-source', workProfile: 'a'
      },
      jobId: 'thread-job', attemptNumber: 1
    }, {
      idempotency_key: 'thread-key', parent_id: 'thread-job', attempt_number: 1
    }),
    runtimeRecord('action_submission', 'thread-job', {
      actionId: 'thread-job', jobId: 'thread-job', idempotencyKey: 'thread-key',
      state: 'prepared', preparedAt: at, startedAt: null, receipt: null,
      usageReservationId: null, resolutionState: null, completedAt: null
    }, {
      idempotency_key: 'thread-key', parent_id: 'thread-job', state: 'prepared'
    })
  ];
  const snapshot = addRuntime(baseSnapshot(), rows);
  snapshot.usageReservations = page([{
    id: 'usage-1', bucket: 'ordinaryComments',
    chain_json: '["ordinaryComments","commentReplyAttempts"]',
    estimate: 37, actual: null, job_id: 'comment-job', day_utc: dayUtc,
    status: 'pending', created_at: at, updated_at: at, usage_source: null
  }]);
  snapshot.communityActionReservations = page([{
    idempotency_key: 'community-key', day_utc: dayUtc,
    bucket: 'ordinary_comment', action_type: 'thread-participation',
    amount: 1, status: 'pending', created_at: at, updated_at: at, settled_at: null
  }]);
  const result = await verifyD1ActivitySnapshot(await seal(snapshot));
  assert.equal(result.status, 'verified');
  assert.equal(result.counts.usageReservations, 1);
  assert.equal(result.counts.communityActionReservations, 1);
});

test('rejects a public usage reservation linked to a different submission', async () => {
  const rows = [
    runtimeRecord('job', 'comment-job', {
      id: 'comment-job', kind: 'ordinary-comment', idempotencyKey: 'comment-key',
      sourceId: 'comment-source', payload: {}
    }),
    runtimeRecord('action_intent', 'comment-job', {
      intent: {
        id: 'comment-job', idempotencyKey: 'comment-key',
        kind: 'ordinary-comment', sourceId: 'comment-source'
      }, jobId: 'comment-job', attemptNumber: 1
    }, { idempotency_key: 'comment-key', parent_id: 'comment-job', attempt_number: 1 }),
    runtimeRecord('action_submission', 'comment-job', {
      actionId: 'comment-job', jobId: 'comment-job', idempotencyKey: 'comment-key',
      state: 'prepared', preparedAt: at, usageReservationId: 'different-reservation'
    }, { idempotency_key: 'comment-key', parent_id: 'comment-job', state: 'prepared' })
  ];
  const snapshot = addRuntime(baseSnapshot(), rows);
  snapshot.usageReservations = page([{
    id: 'usage-1', bucket: 'ordinaryComments',
    chain_json: '["ordinaryComments","commentReplyAttempts"]',
    estimate: 37, actual: null, job_id: 'comment-job', day_utc: dayUtc,
    status: 'pending', created_at: at, updated_at: at, usage_source: null
  }]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /public-usage-reservation-submission-mismatch/u);
});

test('rejects a public usage reservation whose chain has extra or reordered buckets', async () => {
  const rows = [
    runtimeRecord('job', 'comment-job', {
      id: 'comment-job', kind: 'ordinary-comment', idempotencyKey: 'comment-key',
      sourceId: 'comment-source', payload: {}
    }),
    runtimeRecord('action_intent', 'comment-job', {
      intent: {
        id: 'comment-job', idempotencyKey: 'comment-key',
        kind: 'ordinary-comment', sourceId: 'comment-source'
      }, jobId: 'comment-job', attemptNumber: 1
    }, { idempotency_key: 'comment-key', parent_id: 'comment-job', attempt_number: 1 }),
    runtimeRecord('action_submission', 'comment-job', {
      actionId: 'comment-job', jobId: 'comment-job', idempotencyKey: 'comment-key',
      state: 'prepared', preparedAt: at, usageReservationId: 'usage-1'
    }, { idempotency_key: 'comment-key', parent_id: 'comment-job', state: 'prepared' })
  ];
  const snapshot = addRuntime(baseSnapshot(), rows);
  snapshot.usageReservations = page([{
    id: 'usage-1', bucket: 'ordinaryComments',
    chain_json: '["ordinaryComments","extra","commentReplyAttempts"]',
    estimate: 37, actual: null, job_id: 'comment-job', day_utc: dayUtc,
    status: 'pending', created_at: at, updated_at: at, usage_source: null
  }]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /public-usage-reservation-chain-mismatch/u);
});

test('rejects a notification linked to a job of the wrong kind', async () => {
  const snapshot = addRuntime(baseSnapshot(), [
    runtimeRecord('job', 'not-a-reply', {
      id: 'not-a-reply', kind: 'ordinary-comment', payload: {}
    }),
    runtimeRecord('notification', 'notification-1', { replyJobId: 'not-a-reply' })
  ]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /notification-reply-job-kind-mismatch/u);
});

test('rejects a community reservation owned by a job of the wrong kind', async () => {
  const snapshot = addRuntime(baseSnapshot(), [
    runtimeRecord('job', 'wrong-owner', {
      id: 'wrong-owner', kind: 'follow-agent',
      payload: { communityReservationKey: 'community-key' }
    })
  ]);
  snapshot.communityActionReservations = page([{
    idempotency_key: 'community-key', day_utc: dayUtc,
    bucket: 'ordinary_comment', action_type: 'thread-participation',
    amount: 1, status: 'pending', created_at: at, updated_at: at, settled_at: null
  }]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /community-reservation-owner-kind-mismatch/u);
});

test('rejects a missing research history generation', async () => {
  const snapshot = baseSnapshot();
  snapshot.researchHistoryGenerations = page([
    { kind: 'joined-discussion', generation: 0 },
    { kind: 'joined-conversation', generation: 0 },
    { kind: 'muted-discussion', generation: 0 }
  ]);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /research-history-generation-missing:discussion-candidate/u);
});

test('accepts only a completed legacy thread with positive visible readback when submission is absent', async () => {
  const rows = [
    runtimeRecord('job', 'legacy-thread', {
      id: 'legacy-thread', kind: 'thread-participation', idempotencyKey: 'legacy-thread-key',
      sourceId: 'legacy-thread-source', payload: {}
    }, { state: 'completed' }),
    runtimeRecord('action_intent', 'legacy-thread', {
      intent: {
        id: 'legacy-thread', idempotencyKey: 'legacy-thread-key',
        kind: 'thread-participation', sourceId: 'legacy-thread-source'
      },
      jobId: 'legacy-thread'
    }, {
      idempotency_key: 'legacy-thread-key', parent_id: 'legacy-thread'
    }),
    runtimeRecord('action_outcome', 'legacy-thread', {
      actionId: 'legacy-thread', idempotencyKey: 'legacy-thread-key',
      resolution: { state: 'visible' },
      publicReadbackEvidence: { visible: true }
    }, { parent_id: 'legacy-thread' })
  ];
  const snapshot = addRuntime(baseSnapshot(), rows);
  assert.equal((await verifyD1ActivitySnapshot(await seal(snapshot))).status, 'verified');
});

test('rejects legacy thread outcomes without completed ownership and positive readback', async () => {
  const baseRows = [
    runtimeRecord('job', 'legacy-thread', {
      id: 'legacy-thread', kind: 'thread-participation', idempotencyKey: 'legacy-thread-key',
      sourceId: 'legacy-thread-source', payload: {}
    }, { state: 'completed' }),
    runtimeRecord('action_intent', 'legacy-thread', {
      intent: {
        id: 'legacy-thread', idempotencyKey: 'legacy-thread-key',
        kind: 'thread-participation', sourceId: 'legacy-thread-source'
      },
      jobId: 'legacy-thread'
    }, { idempotency_key: 'legacy-thread-key', parent_id: 'legacy-thread' }),
    runtimeRecord('action_outcome', 'legacy-thread', {
      actionId: 'legacy-thread', idempotencyKey: 'legacy-thread-key',
      resolution: { state: 'visible' }, publicReadbackEvidence: { visible: true }
    }, { parent_id: 'legacy-thread' })
  ];

  for (const [label, mutate] of [
    ['non-completed owner', rows => { rows[0].state = 'held'; }],
    ['missing positive visibility', rows => {
      const outcome = JSON.parse(rows[2].payload_json);
      outcome.publicReadbackEvidence.visible = false;
      rows[2].payload_json = JSON.stringify(outcome);
    }]
  ]) {
    const rows = baseRows.map(row => ({ ...row }));
    mutate(rows);
    const snapshot = addRuntime(baseSnapshot(), rows);
    await seal(snapshot);
    await assert.rejects(verifyD1ActivitySnapshot(snapshot),
      /action-outcome-submission-orphan/u, label);
  }
});

test('rejects an action outcome without its durable submission record', async () => {
  const rows = [
    runtimeRecord('job', 'job-outcome', {
      id: 'job-outcome', kind: 'ordinary-comment', idempotencyKey: 'outcome-key',
      sourceId: 'outcome-source', payload: {}
    }),
    runtimeRecord('action_intent', 'job-outcome', {
      intent: {
        id: 'job-outcome', idempotencyKey: 'outcome-key',
        kind: 'ordinary-comment', sourceId: 'outcome-source'
      },
      jobId: 'job-outcome', attemptNumber: 1
    }, {
      idempotency_key: 'outcome-key', parent_id: 'job-outcome', attempt_number: 1
    }),
    runtimeRecord('action_outcome', 'job-outcome', {
      actionId: 'job-outcome', idempotencyKey: 'outcome-key',
      transportOutcome: 'not-sent', resolution: { state: 'not-visible' }
    }, {
      idempotency_key: 'outcome-key', parent_id: 'job-outcome'
    })
  ];
  const snapshot = addRuntime(baseSnapshot(), rows);
  await seal(snapshot);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /action-outcome-submission-orphan/u);
});

test('rejects a changed snapshot after its fingerprint was sealed', async () => {
  const snapshot = await seal(baseSnapshot());
  snapshot.researchSchedules = page([{ name: 'discussion', next_at: at }]);
  await assert.rejects(verifyD1ActivitySnapshot(snapshot),
    /fingerprint-mismatch/u);
});
