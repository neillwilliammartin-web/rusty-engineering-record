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
  db.exec(readFileSync(new URL('../fixtures/d1/public-action-authority-fence.sql', import.meta.url), 'utf8'));

  await insertSubmission(db, 'already-started', 'started');
  await insertSubmission(db, 'prepared-before-fence', 'prepared');
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-1', at).run();

  await assert.rejects(insertSubmission(db, 'new-after-fence', 'prepared'),
    /rusty-public-action-authority-fenced/u);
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

  // Existing started work may advance only through the receipt/readback
  // evidence transitions; its immutable owner/action identity cannot change.
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',idempotency_key=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind('tampered-idempotency-key', 'already-started').run(),
  /rusty-public-action-submission-transition-protected/u);
  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',payload_json=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(JSON.stringify({
    actionId: 'different-action', idempotencyKey: 'idem-already-started', state: 'receipt-saved'
  }), 'already-started').run(),
  /rusty-public-action-submission-transition-protected/u);

  // A send already marked started before the fence may still save its receipt
  // and rendered readback; the separate drain proof must account for it.
  await db.prepare(
    "UPDATE rusty_runtime_records SET state='receipt-saved',updated_at=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(at, 'already-started').run();
  await db.prepare(
    "UPDATE rusty_runtime_records SET state='readback-saved',updated_at=? " +
    "WHERE record_type='action_submission' AND record_id=?"
  ).bind(at, 'already-started').run();

  // Outcome evidence remains writable so already-started work can be drained.
  await db.prepare(
    "INSERT INTO rusty_runtime_records(record_type,record_id,created_at,updated_at,payload_json) " +
    "VALUES('action_outcome','outcome-1',?,?,?)"
  ).bind(at, at, JSON.stringify({ actionId: 'already-started' })).run();
});

test('one-way fence blocks the legacy community executor pre-POST job start but allows GET-only recovery', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../fixtures/d1/public-action-authority-fence.sql', import.meta.url), 'utf8'));
  const insertJob = async (id, reason) => db.prepare(
    'INSERT INTO rusty_runtime_records(record_type,record_id,state,created_at,updated_at,payload_json) ' +
    "VALUES('job',?,'queued',?,?,?)"
  ).bind(id, at, at, JSON.stringify({
    kind: 'thread-participation',
    communityReservationKey: 'community:' + id,
    reason
  })).run();

  await insertJob('legacy-community-fresh', 'queued-before-reserve');
  await insertJob('legacy-community-readback', 'readback-only-recovery-requeued');
  await insertJob('legacy-community-reused-reservation', 'reconciling-existing-community-action-reservation');
  await db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('generation-legacy-community', at).run();

  await assert.rejects(db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    communityReservationKey: 'community:legacy-community-fresh',
    reason: 'community-action-intent-and-budget-saved'
  }), 'legacy-community-fresh').run(),
  /rusty-public-action-authority-fenced-legacy-community-executor/u);

  const readback = await db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    communityReservationKey: 'community:legacy-community-readback',
    reason: 'readback-only-recovery-requeued'
  }), 'legacy-community-readback').run();
  assert.equal(readback.meta.changes, 1);

  const reused = await db.prepare(
    "UPDATE rusty_runtime_records SET state='running',updated_at=?,payload_json=? " +
    "WHERE record_type='job' AND record_id=?"
  ).bind(at, JSON.stringify({
    kind: 'thread-participation',
    communityReservationKey: 'community:legacy-community-reused-reservation',
    reason: 'reconciling-existing-community-action-reservation'
  }), 'legacy-community-reused-reservation').run();
  assert.equal(reused.meta.changes, 1);
});

test('the fence preserves submission evidence and cannot be replaced, updated or deleted', async () => {
  const db = createD1();
  db.exec(readFileSync(new URL('../fixtures/d1/public-action-authority-fence.sql', import.meta.url), 'utf8'));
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
