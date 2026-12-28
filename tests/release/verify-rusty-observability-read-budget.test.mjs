import assert from 'node:assert/strict';
import test from 'node:test';

import { ADAPTIVE_CRON_CPU_ANALYTICS_QUERY } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

test('adaptive Cron recovery query is limited to the exact Worker and one-minute interval', () => {
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /workersInvocationsAdaptive/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /limit: 10/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /scriptName: "rusty-moltbook-live"/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /datetime_geq: \$cpuStart/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /datetime_lt: \$cpuUntil/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /sum \{ requests errors \}/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /quantiles \{ cpuTimeP95 cpuTimeP999 \}/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /dimensions \{ datetime scriptName status eventType \}/u);
  assert.doesNotMatch(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /workersInvocationsScheduled|telemetry\/query/u);
});

test('adaptive Cron query returns the fields needed to reject RPC, duplicate, failed and high-CPU groups', () => {
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /requests errors/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /cpuTimeP95 cpuTimeP999/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /eventType/u);
  assert.match(ADAPTIVE_CRON_CPU_ANALYTICS_QUERY, /status/u);
});
