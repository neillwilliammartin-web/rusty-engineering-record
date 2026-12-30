import test from 'node:test';
import assert from 'node:assert/strict';
import {
  profileHeartbeatIndex,
  profileCommentAllowance,
  nextProfileCommentWake,
  pacedCommentAllowance,
  getProfileCommentPacingHold
} from '../../src/domain/profile-comment-pacing.js';

test('profiles receive 24 natural slots and one extra paced opportunity at wake twelve', () => {
  assert.equal(profileHeartbeatIndex('2026-12-25T00:14:59Z', 'a'), 0);
  assert.equal(profileHeartbeatIndex('2026-12-25T00:15:00Z', 'a'), 1);
  assert.equal(profileHeartbeatIndex('2026-12-25T00:45:00Z', 'b'), 1);
  assert.equal(profileCommentAllowance('2026-12-25T11:15:00Z', 'a'), 13);
  assert.equal(profileCommentAllowance('2026-12-25T11:45:00Z', 'b'), 13);
  assert.equal(profileCommentAllowance('2026-12-25T23:15:00Z', 'a'), 25);
  assert.equal(profileCommentAllowance('2026-12-25T23:45:00Z', 'b'), 25);
  assert.equal(pacedCommentAllowance('2026-12-25T23:45:00Z'), 50);
});

test('the shared pacing curve releases exactly 25 opportunities to each profile', () => {
  let previousAllowance = 0;
  const profileTotals = { a: 0, b: 0 };
  const bonusWakes = [];
  for (let index = 0; index < 48; index += 1) {
    const at = new Date(Date.UTC(2026, 11, 25, 0, 15 + index * 30)).toISOString();
    const allowance = pacedCommentAllowance(at);
    const released = allowance - previousAllowance;
    const profile = index % 2 === 0 ? 'a' : 'b';
    profileTotals[profile] += released;
    if (released > 1) bonusWakes.push({ at, profile, released });
    assert.ok(released === 1 || released === 2);
    previousAllowance = allowance;
  }
  assert.deepEqual(profileTotals, { a: 25, b: 25 });
  assert.deepEqual(bonusWakes, [
    { at: '2026-12-25T11:15:00.000Z', profile: 'a', released: 2 },
    { at: '2026-12-25T11:45:00.000Z', profile: 'b', released: 2 }
  ]);
  assert.equal(previousAllowance, 50);
  assert.equal(pacedCommentAllowance('2026-12-26T00:15:00.000Z'), 1);
});

test('next wake stays on the owning profile schedule across midnight', () => {
  assert.equal(nextProfileCommentWake('2026-12-25T11:15:00Z', 'a'), '2026-12-25T12:15:00.000Z');
  assert.equal(nextProfileCommentWake('2026-12-25T11:15:00Z', 'b'), '2026-12-25T11:45:00.000Z');
  assert.equal(nextProfileCommentWake('2026-12-25T23:50:00Z', 'b'), '2026-12-26T00:45:00.000Z');
});

test('saved work cannot be submitted by the other profile', () => {
  assert.deepEqual(getProfileCommentPacingHold({
    now: '2026-12-25T09:45:00Z', actionProfile: 'a', currentWorkProfile: 'b', sharedCommitted: 4
  }), { reason: 'comment-profile-mismatch', nextAttemptAt: '2026-12-25T10:15:00.000Z' });
});

test('unused profile opportunity capacity remains available in the shared pool', () => {
  assert.equal(getProfileCommentPacingHold({
    now: '2026-12-25T23:45:00Z', actionProfile: 'b', currentWorkProfile: 'b',
    sharedCommitted: 49
  }), null);
});

test('a profile may exceed its 25-opportunity target when shared capacity remains', () => {
  assert.equal(getProfileCommentPacingHold({
    now: '2026-12-25T23:15:00Z', actionProfile: 'a', currentWorkProfile: 'a',
    sharedCommitted: 36
  }), null);
});

test('unattributed legacy reservations use the shared pacing schedule', () => {
  assert.deepEqual(getProfileCommentPacingHold({
    now: '2026-12-25T11:15:00Z', actionProfile: null, currentWorkProfile: 'a',
    sharedCommitted: 24
  }), { reason: 'profile-comment-pacing', nextAttemptAt: '2026-12-25T11:45:00.000Z' });
});

test('the shared daily ceiling applies to the combined ledger', () => {
  assert.deepEqual(getProfileCommentPacingHold({
    now: '2026-12-25T23:45:00Z', actionProfile: 'b', currentWorkProfile: 'b',
    sharedCommitted: 50
  }), { reason: 'profile-comment-daily-limit', nextAttemptAt: '2026-12-26T00:00:00.000Z' });
});

test('invalid accounting fails closed and fractional reservations round up', () => {
  assert.throws(() => profileHeartbeatIndex('bad', 'a'), /timestamp/u);
  assert.throws(() => profileCommentAllowance('2026-12-25T00:00:00Z', 'x'), /profile/u);
  assert.equal(getProfileCommentPacingHold({
    now: '2026-12-25T00:15:00Z', actionProfile: 'a', currentWorkProfile: 'a',
    sharedCommitted: null
  }).reason, 'profile-comment-budget-unavailable');
  assert.deepEqual(getProfileCommentPacingHold({
    now: '2026-12-25T23:50:00Z', actionProfile: 'a', currentWorkProfile: 'a',
    sharedCommitted: 49.5
  }), { reason: 'profile-comment-daily-limit', nextAttemptAt: '2026-12-26T00:00:00.000Z' });
});
