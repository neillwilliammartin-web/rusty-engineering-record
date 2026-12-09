# Stage 42 — Retired AI allowance removed from test fixtures

Date: 8 December 2026

## Purpose

Make sure the retired Rusty budget cannot quietly remain in V1's test setup or give misleading results.

## Changes

- Replaced old 9,000 working / 1,000 reserve settings in test fixtures with the V1 calculated 6,821 working / 3,179 safety margin.
- Updated the D1 AI usage report test to expect the V1 working limit and remaining balance.
- Kept the generic small-budget warning test independent, using a 500-Neuron example.
- Searched all source and test files for retired working-limit and reserve configurations. No retired configurations or report expectations remain.

## Verification

- Full offline test suite: **357 passed, 0 failed**.
- Retired allowance configuration scan: passed.
- `git diff --check`: passed.
- The full-day replay still checks all 54 AI calls across the six protected work lanes.
- The 30-day conversation replay and heartbeat priority tests remain passing.

## Safety

No production deployment, live AI inference, public Moltbook action, Worker/D1/Cron/secret change, paid service, upgrade or provisioning. Live Rusty remains untouched.

## Next

Extend the recovery replay so a deferred scheduled post is retried at the next safe opportunity, while its stable idempotency key prevents duplicate publication after a restart. Keep production untouched.
