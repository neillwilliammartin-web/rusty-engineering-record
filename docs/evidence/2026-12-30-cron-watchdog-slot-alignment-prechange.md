# Independent Cron watchdog slot alignment — pre-change audit

**Recorded:** 2026-12-30T17:55:25.655Z UTC
**PR:** #1611
**Current reviewed head:** `ff6095b428a3d55933640fef2502f792372d4642`
**Files:** `scripts/rusty-cron-watchdog.mjs`, `tests/rusty-cron-watchdog.test.mjs`

## Finding

The watchdog's production query constant is already `15,45 * * * *`, but its expected-slot generator still uses `[40, 10]`. Its test title, expected slots, GraphQL assertion and scheduled-event fixtures likewise encode :10/:40. This makes the watchdog query look for :15/:45 invocations while classifying :10/:40 timestamps; the exact-head watchdog test fails at the stale GraphQL expectation.

## Planned correction

Align the watchdog's expected minute list and all watchdog-specific scheduled-time fixtures/assertions to :15/:45. Preserve the separate account-wide usage poller at :10/:40. Do not alter the Worker Cron configuration in this slice; the candidate-wide Worker schedule mismatch remains a separate release blocker and requires full audit. No live schedule change.

## Safety

Offline source/test correction only. No live Cloudflare read or write, deployment, heartbeat or public Moltbook action.
