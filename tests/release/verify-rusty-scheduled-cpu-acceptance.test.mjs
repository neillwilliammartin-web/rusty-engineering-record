import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FREE_PLAN_LIMITS,
  mergeScheduledCpuAnalytics
} from '../../scripts/verify-rusty-d1-free-reserve.mjs';

const windows = [
  { from: '2026-12-26T00:00:00.000Z', to: '2026-12-27T00:00:00.000Z' },
  { from: '2026-12-27T00:00:00.000Z', to: '2026-12-28T00:00:00.000Z' }
];

function response(groups) {
  return {
    errors: [],
    data: { viewer: { accounts: [{ workersInvocationsScheduled: groups }] } }
  };
}

test('historical Cron CPU diagnostics accept a missing 07:45 slot without blocking release', () => {
  const accountAnalytics = {
    errors: [],
    data: { viewer: { accounts: [{ marker: 'account analytics' }] } }
  };
  const merged = mergeScheduledCpuAnalytics(
    accountAnalytics,
    [
      response([{ scheduledDatetime: '2026-12-26T00:15:00.000Z' }]),
      response([{ scheduledDatetime: '2026-12-27T07:15:00.000Z' }])
    ],
    windows
  );

  assert.deepEqual(
    merged.data.viewer.accounts[0].workersInvocationsScheduled.map(row => row.scheduledDatetime),
    ['2026-12-26T00:15:00.000Z', '2026-12-27T07:15:00.000Z']
  );
});

test('historical Cron CPU diagnostics may be empty; the separate offline CPU ceiling remains 10 ms', () => {
  const accountAnalytics = {
    errors: [],
    data: { viewer: { accounts: [{ marker: 'account analytics' }] } }
  };
  const merged = mergeScheduledCpuAnalytics(
    accountAnalytics,
    [response([]), response([])],
    windows
  );

  assert.deepEqual(merged.data.viewer.accounts[0].workersInvocationsScheduled, []);
  assert.equal(FREE_PLAN_LIMITS.workerCpuLimitMs, 10);
});
