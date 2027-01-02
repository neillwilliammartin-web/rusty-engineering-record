import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createD1 } from '../helpers/d1.js';

const at = '2027-01-01T19:05:00.000Z';

async function insertSubmission(db, id, state) {
  return db.prepare(
    'INSERT INTO rusty_runtime_records ' +
    '(record_type,record_id,idempotency_key,parent_id,state,created_at,updated_at,payload_json) ' +
    "VALUES ('action_submission',?,?,?,?,?,?,?)"
  ).bind(
    id, 'idem-' + id, 'job-' + id, state, at, at,
    JSON.stringify({ actionId: id, idempotencyKey: 'idem-' + id, state })
  ).run();
}

test('one-way D1 authority fence blocks new submissions and prepared-to-started sends', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));

  await insertSubmission(db, 'already-started', 'started');
  await insertSubmission(db, 'prepared-before-fence', 'prepared');
  await insertSubmission(db, 'prepared-no-send', 'prepared');
  await insertSubmission(db, 'prepared-accepted-outcome', 'prepared');
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) " +
    "VALUES('job','job-to-submission','queued',?,?,?)"
  ).bind(at, at, JSON.stringify({ kind: 'ordinary-comment' })).run();
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-1', at).run();

  await assert.rejects(insertSubmission(db, 'new-after-fence', 'prepared'),
    /rusty-public-action-authority-fenced/u);
  await assert.rejects(insertSubmission(db, 'new-started-after-fence', 'started'),
    /rusty-public-action-authority-fenced/u);
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET record_type='action_submission' " +
    "WHERE record_type='job' AND record_id='job-to-submission'"
  ).run(), /rusty-public-action-authority-fenced/u);
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='started',updated_at=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(at, 'prepared-before-fence').run(),
  /rusty-public-action-authority-fenced/u);

  // A fenced prepared row cannot be forged into a receipt or otherwise
  // advanced without the pre-fence started state.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',updated_at=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(at, 'prepared-before-fence').run(),
  /rusty-public-action-submission-transition-protected/u);

  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='readback-saved',updated_at=?, " +
    "payload_json=json_set(payload_json,'$.state','readback-saved', " +
    "'$.resolutionState','visible','$.completedAt',?) " +
    "WHERE record_type='action_submission' AND record_id='prepared-before-fence'"
  ).bind(at, at).run(),
  /rusty-public-action-submission-transition-protected/u);

  // Existing started work may advance only through the receipt/readback
  // evidence transitions; its immutable owner/action identity cannot change.
  await db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',updated_at=?, " +
    "payload_json=json_set(payload_json,'$.state','receipt-saved', " +
    "'$.receipt',json_object('transportOutcome','accepted'),'$.receiptSavedAt',?) " +
    "WHERE record_type='action_submission' AND record_id='already-started'"
  ).bind(at, at).run();
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',idempotency_key=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind('tampered-idempotency-key', 'already-started').run(),
  /rusty-public-action-submission-transition-protected/u);
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',payload_json=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(JSON.stringify({
    actionId: 'different-action', idempotencyKey: 'idem-already-started', state: 'receipt-saved',
    receipt: { transportOutcome: 'accepted' }, receiptSavedAt: at
  }), 'already-started').run(),
  /rusty-public-action-submission-transition-protected/u);

  // Every SQL identity/ownership field remains immutable even when the
  // requested state transition itself would otherwise be permitted.
  for (const [column, value] of [
    ['record_id', 'tampered-record-id'],
    ['parent_id', 'tampered-parent-id'],
    ['secondary_key', 'tampered-secondary-key'],
    ['tertiary_key', 'tampered-tertiary-key'],
    ['attempt_number', 99],
    ['priority', 99],
    ['scheduled_at', at],
    ['next_attempt_at', at],
    ['day_utc', '2027-01-02'],
    ['bucket', 'tampered-bucket'],
    ['amount', 1],
    ['created_at', '2027-01-02T00:00:00.000Z']
  ]) {
    await assert.rejects(db.prepare(
      `UPDATE rusty_runtime_records SET state='receipt-saved', ${column}=? ` +
      "WHERE record_type='action_submission' AND record_id='already-started'"
    ).bind(value).run(), /rusty-public-action-submission-transition-protected/u, column);
  }
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved', " +
    "payload_json=json_set(payload_json,'$.communityReservationId','tampered-reservation') " +
    "WHERE record_type='action_submission' AND record_id='already-started'"
  ).run(), /rusty-public-action-submission-transition-protected/u);

  // A send already marked started before the fence may still save its receipt
  // and rendered readback; the separate drain proof must account for it.
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','already-started',?,?,?)"
  ).bind(at, at, JSON.stringify({
    actionId: 'already-started', resolution: { state: 'visible', retryable: false }
  })).run();
  await db.prepare(
    "UPDATE rusty_runtime_records SET state='readback-saved',updated_at=?, " +
    "payload_json=json_set(payload_json,'$.state','readback-saved', " +
    "'$.resolutionState','visible','$.completedAt',?) " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(at, at, 'already-started').run();

  // A prepared marker cannot be paired with an accepted outcome after the
  // fence; that would falsely authorise a no-send closure.
  const acceptedEntry = {
    actionId: 'prepared-accepted-outcome',
    transportOutcome: 'accepted',
    resolution: { state: 'not-visible', retryable: false },
    recordedAt: at,
    sequence: 1
  };
  await assert.rejects(db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','prepared-accepted-outcome',?,?,?)"
  ).bind(at, at, JSON.stringify({ ...acceptedEntry, _history: [acceptedEntry] })).run(),
  /rusty-public-action-outcome-not-authorised/u);

  // A prepared marker may close without a POST only through the explicit
  // no-send/readback terminal state. The repository separately requires a
  // durable matching action_outcome before invoking this transition.
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','prepared-no-send',?,?,?)"
  ).bind(at, at, JSON.stringify({
    actionId: 'prepared-no-send', transportOutcome: 'not-sent',
    resolution: { state: 'not-visible', retryable: true }
  })).run();
  const noSend = await db.prepare(
    "UPDATE rusty_runtime_records SET state='readback-saved',updated_at=?, " +
    "payload_json=json_set(payload_json,'$.state','readback-saved', " +
    "'$.resolutionState','not-visible','$.completedAt',?) " +
    "WHERE record_type='action_submission' AND record_id='prepared-no-send' AND state='prepared'"
  ).bind(at, at).run();
  assert.equal(noSend.meta.changes, 1);

  // New outcome evidence is accepted only when it belongs to a pre-fence
  // started submission and carries a single consistent history entry.
  const startedOutcomeEntry = {
    actionId: 'already-started',
    resolution: { state: 'visible', retryable: false },
    recordedAt: at,
    sequence: 1
  };
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','outcome-1',?,?,?)"
  ).bind(at, at, JSON.stringify({ ...startedOutcomeEntry, _history: [startedOutcomeEntry] })).run();
});

test('one-way fence blocks every legacy public-action job start while allowing terminal GET-only recovery writes', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  const insertJob = async (id, state = 'queued', reason = 'queued-before-reserve') => db.prepare(
    'INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('job',?,?,?,?,?)"
  ).bind(id, state, at, at, JSON.stringify({
    kind: 'thread-participation',
    payload: { communityReservationKey: 'community:' + id },
    reason
  })).run();

  await insertJob('legacy-community-fresh');
  await insertJob('legacy-community-readback');
  await insertJob('legacy-community-reused-reservation');
  await insertJob('marker-backed-community');
  await insertJob('legacy-community-already-running', 'running');
  await db.prepare(
    'INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('job','legacy-discovery-already-running','running',?,?,?)"
  ).bind(at, at, JSON.stringify({ kind: 'discovery', payload: {} })).run();
  await db.prepare(
    'INSERT INTO rusty_runtime_records(record_type,record_id,idempotency_key,parent_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('action_submission',?,?,?,?,?,?,?)"
  ).bind(
    'marker-backed-submission', 'idem-marker-backed', 'marker-backed-community', 'prepared', at, at,
    JSON.stringify({ actionId: 'marker-backed-submission', idempotencyKey: 'idem-marker-backed', state: 'prepared' })
  ).run();
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-legacy-community', at).run();

  // The normal legacy executor transition is blocked.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    payload: { communityReservationKey: 'community:legacy-community-fresh' },
    reason: 'community-action-intent-and-budget-saved'
  }), 'legacy-community-fresh').run(),
  /rusty-public-action-authority-fenced-public-action/u);

  // A caller cannot bypass the fence by changing the descriptive reason to
  // the GET-only recovery label. The DB fence protects the send-start state,
  // not a caller-controlled reason string.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    payload: { communityReservationKey: 'community:legacy-community-readback' },
    reason: 'readback-only-recovery-requeued'
  }), 'legacy-community-readback').run(),
  /rusty-public-action-authority-fenced-public-action/u);

  // Removing the reservation key in the same UPDATE cannot hide a send start;
  // the trigger checks both the pre-update and post-update persisted payload.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    payload: {},
    reason: 'legacy-start-with-key-stripped'
  }), 'legacy-community-reused-reservation').run(),
  /rusty-public-action-authority-fenced-public-action/u);

  // Inserting an already-running community job is also not a permitted
  // alternate entrypoint after the one-way fence.
  await assert.rejects(insertJob('legacy-community-inserted-running', 'running'),
    /rusty-public-action-authority-fenced-public-action/u);

  // A prepared marker does not make a new job-running transition safe: an
  // older Worker may ignore the marker and send directly. Block it before
  // allowing the executor to reach its later prepared→started call.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, 'marker-backed-community').run(),
  /rusty-public-action-authority-fenced-public-action/u);
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='started',updated_at=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(at, 'marker-backed-submission').run(),
  /rusty-public-action-authority-fenced/u);

  // The same fence covers public-action job kinds that do not carry a
  // community reservation key; an older direct sender cannot bypass it by
  // avoiding action_submission markers entirely.
  for (const kind of ['post', 'ordinary-comment', 'notification-reply']) {
    const id = 'legacy-' + kind + '-start';
    await db.prepare(
      'INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
      "VALUES('job',?,'queued',?,?,?)"
    ).bind(id, at, at, JSON.stringify({ kind, payload: {} })).run();
    await assert.rejects(db.prepare(
      "UPDATE rusty_runtime_records SET state='running',updated_at=? " +
      "WHERE record_type='job' AND record_id=?"
    ).bind(at, id).run(), /rusty-public-action-authority-fenced-public-action/u, kind);
  }

  // An already-running non-public job cannot be relabelled into a public action.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET payload_json=json_set(payload_json,'$.kind','post'),updated_at=? " +
    "WHERE record_type='job' AND record_id='legacy-discovery-already-running' AND state='running'"
  ).bind(at).run(), /rusty-public-action-authority-fenced-public-action/u);

  // A pre-fence running public job cannot be relabelled into a different
  // public action while retaining the same running state.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET payload_json=json_set(payload_json,'$.kind','ordinary-comment'),updated_at=? " +
    "WHERE record_type='job' AND record_id='legacy-community-already-running' AND state='running'"
  ).bind(at).run(), /rusty-public-action-authority-fenced-public-action/u);

  // A job already running before activation may persist same-state progress,
  // but its outstanding send must be drained/quarantined before cutover.
  const existingRunningReadback = await db.prepare(
    "UPDATE rusty_runtime_records SET updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=? AND state='running'"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    payload: { communityReservationKey: 'community:legacy-community-already-running' },
    reason: 'readback-only-recovery-progress'
  }), 'legacy-community-already-running').run();
  assert.equal(existingRunningReadback.meta.changes, 1);

  // GET-only reconciliation persists its terminal observation directly; it
  // does not need to persist a running/send-start transition.
  const readback = await db.prepare(
    "UPDATE rusty_runtime_records SET state='completed',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    payload: { communityReservationKey: 'community:legacy-community-readback' },
    reason: 'reused-reservation-public-readback-visible'
  }), 'legacy-community-readback').run();
  assert.equal(readback.meta.changes, 1);

  const reused = await db.prepare(
    "UPDATE rusty_runtime_records SET state='held',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    payload: { communityReservationKey: 'community:legacy-community-reused-reservation' },
    reason: 'reused-reservation-readback-unavailable'
  }), 'legacy-community-reused-reservation').run();
  assert.equal(reused.meta.changes, 1);
});

test('the fence preserves submission evidence and cannot be replaced, updated or deleted', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  await insertSubmission(db, 'prepared-before-fence', 'prepared');
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-1', at).run();

  await assert.rejects(db.prepare(
    "DELETE FROM rusty_runtime_records WHERE record_type='action_submission' AND record_id=?"
  ).bind('prepared-before-fence').run(),
  /rusty-public-action-evidence-protected/u);
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET record_type='job' WHERE record_type='action_submission' AND record_id=?"
  ).bind('prepared-before-fence').run(),
  /rusty-public-action-identity-protected/u);
  await assert.rejects(db.prepare(
    'UPDATE rusty_public_action_authority_fence SET generation=? WHERE fence_id=1'
  ).bind('generation-2').run(),
  /rusty-public-action-fence-immutable/u);
  await assert.rejects(db.prepare(
    'DELETE FROM rusty_public_action_authority_fence WHERE fence_id=1'
  ).run(), /rusty-public-action-fence-immutable/u);
  await assert.rejects(db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-2', at).run(),
  /rusty-public-action-fence-already-activated/u);
});


test('proposed fence SQL blocks started inserts and record-type update aliases after activation', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) " +
    "VALUES('job','alias-to-submission','queued',?,?,?)"
  ).bind(at, at, JSON.stringify({ kind: 'ordinary-comment' })).run();
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-alias-check', at).run();

  await assert.rejects(db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) " +
    "VALUES('action_submission','new-started-insert','started',?,?,?)"
  ).bind(at, at, JSON.stringify({ actionId: 'new-started-insert', state: 'started' })).run(),
  /rusty-public-action-authority-fenced/u);

  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET record_type='action_submission',state='prepared' " +
    "WHERE record_type='job' AND record_id=?"
  ).bind('alias-to-submission').run(),
  /rusty-public-action-authority-fenced/u);
});


test('the proposed fence blocks REPLACE and UPSERT write aliases after activation', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  await insertSubmission(db, 'replace-prepared-submission', 'prepared');
  await db.prepare(
    'INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('job','upsert-public-job','queued',?,?,?)"
  ).bind(at, at, JSON.stringify({ kind: 'ordinary-comment', payload: {} })).run();
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-write-alias-check', at).run();

  // INSERT OR REPLACE must not replace a pre-fence prepared marker with a
  // started marker; the BEFORE INSERT fence fires before conflict handling.
  await assert.rejects(db.prepare(
    'INSERT OR REPLACE INTO rusty_runtime_records ' +
    '(record_type,record_id,idempotency_key,parent_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('action_submission','replace-prepared-submission','idem-replace','job-replace','started',?,?,?)"
  ).bind(at, at, JSON.stringify({ actionId: 'replace-prepared-submission', state: 'started' })).run(),
  /rusty-public-action-authority-fenced/u);

  // A queued insert row can reach the UPSERT update arm, but that arm must
  // still be stopped when it changes the existing job to running/public.
  await assert.rejects(db.prepare(
    'INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('job','upsert-public-job','queued',?,?,?) " +
    "ON CONFLICT(record_type,record_id) DO UPDATE SET state='running',payload_json=excluded.payload_json,updated_at=excluded.updated_at"
  ).bind(at, at, JSON.stringify({ kind: 'ordinary-comment', payload: {} })).run(),
  /rusty-public-action-authority-fenced-public-action/u);

  // REPLACE of a public job already in running must also be rejected.
  await assert.rejects(db.prepare(
    'INSERT OR REPLACE INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('job','replace-public-job','running',?,?,?)"
  ).bind(at, at, JSON.stringify({ kind: 'post', payload: {} })).run(),
  /rusty-public-action-authority-fenced-public-action/u);

  // The singleton fence itself cannot be reset via REPLACE or UPSERT.
  await assert.rejects(db.prepare(
    'INSERT OR REPLACE INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-replaced', at).run(),
  /rusty-public-action-fence-already-activated/u);
  await assert.rejects(db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?) ' +
    'ON CONFLICT(fence_id) DO UPDATE SET generation=excluded.generation,activated_at=excluded.activated_at'
  ).bind('generation-upserted', at).run(),
  /rusty-public-action-fence-already-activated|rusty-public-action-fence-immutable/u);
});

test('proposed fence schema and triggers roll back together on a failed migration transaction', async () => {
  const db = createD1();
  const sql = readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8');
  db.exec('BEGIN');
  try {
    db.exec(sql);
    await assert.rejects(db.prepare(
      'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(2,?,?)'
    ).bind('invalid-generation', at).run(), /CHECK constraint failed/u);
    db.exec('ROLLBACK');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const table = await db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='rusty_public_action_authority_fence'"
  ).first();
  assert.equal(table, null, 'failed migration transaction must leave no fence table behind');
});


test('action outcomes require pre-fence submission ownership and append-only history after activation', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  await insertSubmission(db, 'outcome-started', 'started');
  await insertSubmission(db, 'outcome-no-marker', 'prepared');

  const firstEntry = {
    actionId: 'outcome-started',
    transportOutcome: 'unknown-before-recovery',
    resolution: { state: 'uncertain', retryable: false },
    recordedAt: at,
    sequence: 1
  };
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','outcome-started',?,?,?)"
  ).bind(at, at, JSON.stringify({ ...firstEntry, _history: [firstEntry] })).run();

  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-outcome-history', at).run();

  const secondEntry = {
    actionId: 'outcome-started',
    transportOutcome: 'accepted',
    resolution: { state: 'visible', retryable: false },
    recordedAt: '2027-01-01T19:06:00.000Z',
    sequence: 2
  };
  const appended = { ...secondEntry, _history: [firstEntry, secondEntry] };
  const update = await db.prepare(
    "UPDATE rusty_runtime_records SET updated_at=?,payload_json=? " +
    "WHERE record_type='action_outcome' AND record_id='outcome-started'"
  ).bind(secondEntry.recordedAt, JSON.stringify(appended)).run();
  assert.equal(update.meta.changes, 1);

  // A direct top-level rewrite without appending a matching history entry is rejected.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET payload_json=? " +
    "WHERE record_type='action_outcome' AND record_id='outcome-started'"
  ).bind(JSON.stringify({
    actionId: 'outcome-started',
    transportOutcome: 'not-sent',
    resolution: { state: 'not-visible', retryable: true },
    recordedAt: '2027-01-01T19:07:00.000Z',
    sequence: 3,
    _history: [firstEntry, secondEntry]
  })).run(), /rusty-public-action-outcome-history-protected/u);

  // Previous history entries cannot be rewritten while appending a new one.
  const tamperedFirst = { ...firstEntry, transportOutcome: 'not-sent' };
  const thirdEntry = {
    actionId: 'outcome-started',
    transportOutcome: 'not-sent',
    resolution: { state: 'not-visible', retryable: true },
    recordedAt: '2027-01-01T19:07:00.000Z',
    sequence: 3
  };
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET payload_json=? " +
    "WHERE record_type='action_outcome' AND record_id='outcome-started'"
  ).bind(JSON.stringify({
    ...thirdEntry,
    _history: [tamperedFirst, secondEntry, thirdEntry]
  })).run(), /rusty-public-action-outcome-history-protected/u);

  await assert.rejects(db.prepare(
    "DELETE FROM rusty_runtime_records WHERE record_type='action_outcome' AND record_id='outcome-started'"
  ).run(), /rusty-public-action-outcome-protected/u);

  await assert.rejects(db.prepare(
    "INSERT OR REPLACE INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','outcome-started',?,?,?)"
  ).bind(at, at, JSON.stringify({ ...firstEntry, _history: [firstEntry] })).run(),
  /rusty-public-action-outcome-not-authorised/u);

  // A new outcome without a matching pre-fence submission marker is not
  // independent evidence and cannot be used to settle a public action.
  const orphanEntry = {
    actionId: 'outcome-no-marker',
    transportOutcome: 'not-sent',
    resolution: { state: 'not-visible', retryable: true },
    recordedAt: at,
    sequence: 1
  };
  await assert.rejects(db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','orphan-outcome',?,?,?)"
  ).bind(at, at, JSON.stringify({ ...orphanEntry, _history: [orphanEntry] })).run(),
  /rusty-public-action-outcome-not-authorised/u);
});
