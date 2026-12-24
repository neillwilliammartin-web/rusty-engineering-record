import test from 'node:test';
import assert from 'node:assert/strict';
import * as limits from '../../src/domain/limits.js';
import * as ledger from '../../src/domain/resource-ledger.js';
import { createFakeClock } from '../helpers/fakes.js';

function table() {
  return limits.createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 6_821, emergencyReserve: 3_179, warningThreshold: 500 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
}

test('validates a single resource limit table and its parent buckets', () => {
  assert.equal(typeof limits.createLimitTable, 'function');
  assert.equal(table().aiNeurons.workingLimit, 6_821);
  assert.throws(() => limits.createLimitTable({ ai: { dailyLimit: 10, workingLimit: 9, emergencyReserve: 2 } }), /exceed/i);
  assert.throws(() => limits.createLimitTable({ child: { dailyLimit: 5, parent: 'missing' } }), /parent/i);
});

test('counts AI calls separately from measured Neurons', () => {
  assert.equal(typeof ledger.createResourceLedger, 'function');
  const clock = createFakeClock('2026-12-07T10:00:00.000Z');
  const state = ledger.createResourceLedger(table(), { clock });
  const call = ledger.reserveUsage(state, 'aiCalls', 1, 'job-ai');
  const neurons = ledger.reserveUsage(state, 'aiNeurons', 120, 'job-ai');
  assert.equal(call.ok, true);
  assert.equal(neurons.ok, true);
  ledger.settleUsage(state, call.reservation.id, 1);
  ledger.settleUsage(state, neurons.reservation.id, 95);
  assert.equal(ledger.getBudgetDecision(state, 'aiCalls').used, 1);
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').used, 95);
});

test('pending reservations count against the working ceiling before work starts', () => {
  const state = ledger.createResourceLedger(table(), { clock: createFakeClock('2026-12-07T11:00:00.000Z') });
  const reservation = ledger.reserveUsage(state, 'aiNeurons', 6_821, 'large-job');
  assert.equal(reservation.ok, true);
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').status, 'exhausted');
  assert.deepEqual(ledger.reserveUsage(state, 'aiNeurons', 1, 'next-job'), { ok: false, reason: 'exhausted' });
});

test('unknown usage remains reserved conservatively', () => {
  const state = ledger.createResourceLedger(table(), { clock: createFakeClock('2026-12-07T11:00:00.000Z') });
  const reservation = ledger.reserveUsage(state, 'aiNeurons', 6_821, 'unknown-job');
  ledger.holdUnknownUsage(state, reservation.reservation.id);
  const decision = ledger.getBudgetDecision(state, 'aiNeurons');
  assert.equal(decision.uncertain, 6_821);
  assert.equal(decision.status, 'exhausted');
});

test('a later uncertain readback preserves a settled usage reservation', () => {
  const state = ledger.createResourceLedger(table(), {
    clock: createFakeClock('2026-12-24T20:15:00.000Z')
  });
  const reservation = ledger.reserveUsage(state, 'notificationReplies', 1, 'already-visible-reply');
  ledger.settleUsage(state, reservation.reservation.id, 1, { usageSource: 'measured' });

  const recovered = ledger.holdUnknownUsage(state, reservation.reservation.id);
  assert.equal(recovered.status, 'settled');
  assert.equal(recovered.actual, 1);
  const snapshot = ledger.getBudgetDecision(state, 'notificationReplies');
  assert.equal(snapshot.used, 1);
  assert.equal(snapshot.pending, 0);
  assert.equal(snapshot.uncertain, 0);
});

test('uncertain comment usage is not counted as successful until public readback confirms visibility', () => {
  const state = ledger.createResourceLedger(table(), { clock: createFakeClock('2026-12-07T11:00:00.000Z') });
  const reservation = ledger.reserveUsage(state, 'ordinaryComments', 1, 'comment-readback-job');
  ledger.holdUnknownUsage(state, reservation.reservation.id);
  let decision = ledger.getBudgetDecision(state, 'commentReplyAttempts');
  assert.equal(decision.used, 0);
  assert.equal(decision.pending, 0);
  assert.equal(decision.uncertain, 1);
  assert.equal(decision.committed, 1);

  ledger.settleUsage(state, reservation.reservation.id, 1, { usageSource: 'measured' });
  decision = ledger.getBudgetDecision(state, 'commentReplyAttempts');
  assert.equal(decision.used, 1);
  assert.equal(decision.publiclyVisible, 1);
  assert.equal(decision.unverified, 0);
  assert.equal(decision.uncertain, 0);
  assert.equal(decision.committed, 1);
  assert.doesNotThrow(() => ledger.settleUsage(state, reservation.reservation.id, 1),
    'recovery may confirm the same visible action more than once');
  assert.throws(() => ledger.settleUsage(state, reservation.reservation.id, 0),
    /different actual/u);
});

test('daily counters reset at 00:00 UTC without changing yesterday', () => {
  const clock = createFakeClock('2026-12-07T23:59:00.000Z');
  const state = ledger.createResourceLedger(table(), { clock });
  const reservation = ledger.reserveUsage(state, 'aiNeurons', 200, 'late-job');
  ledger.settleUsage(state, reservation.reservation.id, 200);
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').used, 200);
  clock.set('2026-12-08T00:01:00.000Z');
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').used, 0);
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').dayUtc, '2026-12-08');
});

test('ordinary comments can use the shared daily pool while notification replies keep a 15/day lane cap', () => {
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');

  // With no notification replies used, ordinary/joined comments can use the
  // unused notification capacity; only the shared 45/day ceiling applies.
  const ordinaryState = ledger.createResourceLedger(table(), { clock });
  assert.equal(ledger.reserveUsage(ordinaryState, 'ordinaryComments', 45, 'ordinary-full-pool').ok, true);
  assert.deepEqual(
    ledger.reserveUsage(ordinaryState, 'ordinaryComments', 1, 'ordinary-over'),
    { ok: false, reason: 'exhausted' }
  );
  assert.deepEqual(
    ledger.reserveUsage(ordinaryState, 'notificationReplies', 1, 'notification-over-shared'),
    { ok: false, reason: 'exhausted' }
  );
  assert.equal(ledger.getBudgetDecision(ordinaryState, 'commentReplyAttempts').pending, 45);

  // Notification replies also retain their own 15/day cap, with ordinary
  // comments able to use the remaining 30 places in the shared pool.
  const mixedState = ledger.createResourceLedger(table(), { clock });
  assert.equal(ledger.reserveUsage(mixedState, 'notificationReplies', 15, 'notifications').ok, true);
  assert.deepEqual(
    ledger.reserveUsage(mixedState, 'notificationReplies', 1, 'notification-lane-over'),
    { ok: false, reason: 'exhausted' }
  );
  assert.equal(ledger.reserveUsage(mixedState, 'ordinaryComments', 30, 'ordinary-borrowed').ok, true);
  assert.deepEqual(
    ledger.reserveUsage(mixedState, 'ordinaryComments', 1, 'ordinary-over-shared'),
    { ok: false, reason: 'exhausted' }
  );
  assert.equal(ledger.getBudgetDecision(mixedState, 'commentReplyAttempts').pending, 45);
});

test('low balance warns, unreadable usage is unknown and temporary holds expire', () => {
  const custom = limits.createLimitTable({
    aiNeurons: { dailyLimit: 500, workingLimit: 500, warningThreshold: 200 }
  });
  const clock = createFakeClock('2026-12-07T12:00:00.000Z');
  const state = ledger.createResourceLedger(custom, { clock });
  const reservation = ledger.reserveUsage(state, 'aiNeurons', 350, 'warning');
  ledger.settleUsage(state, reservation.reservation.id, 350);
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').status, 'warning');
  state.readable = false;
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').status, 'unknown');
  assert.deepEqual(ledger.reserveUsage(state, 'aiNeurons', 1, 'unknown'), { ok: false, reason: 'unknown' });
  state.readable = true;
  assert.equal(typeof ledger.setTemporaryBudgetHold, 'function');
  ledger.setTemporaryBudgetHold(state, 'aiNeurons', '2026-12-07T12:00:30.000Z', 'lease busy');
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').status, 'temporarily-held');
  clock.set('2026-12-07T12:00:31.000Z');
  assert.equal(ledger.getBudgetDecision(state, 'aiNeurons').status, 'warning');
});

test('legacy settled usage remains separate from public-readback-confirmed usage', () => {
  const state = ledger.createResourceLedger(table(), { clock: createFakeClock('2026-12-07T11:00:00.000Z') });
  const reservation = ledger.reserveUsage(state, 'ordinaryComments', 1, 'legacy-comment-job');
  ledger.settleUsage(state, reservation.reservation.id, 1);
  const decision = ledger.getBudgetDecision(state, 'commentReplyAttempts');
  assert.equal(decision.used, 1);
  assert.equal(decision.publiclyVisible, 0);
  assert.equal(decision.unverified, 1);
  assert.equal(decision.remaining, 44);
});
