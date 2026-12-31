# Offline scheduled-launch benchmark slot fixture — pre-change audit

**Recorded:** 2026-12-30T18:02:32Z UTC
**PR:** #1611
**Reviewed head:** `f95a1d01486a2a842d78407fe28bb2c434af938d`
**File:** `scripts/benchmark-scheduled-launcher.mjs`

## Finding

The offline scheduled-launch benchmark constructs its controller using `OFFICIAL_CRON`, which now correctly represents the natural Worker schedule `:15/:45`. Its fixture timestamp is still `2026-12-23T09:10:46.000Z`. That timestamp is outside the accepted Worker slots, so the Workflow launch is rejected before the fake Workflow provider is called. The benchmark then fails its own expected-phase-count assertion even though the targeted scheduled-handler tests pass.

## Planned correction

Change only the benchmark fixture timestamp to a valid natural slot, retaining seconds-level delivery delay (use `2026-12-23T09:15:46.000Z`). Keep the account-wide D1 usage poller schedule at `:10/:40`; do not change production Cron configuration, poller timing, or any live resources.

## Safety

Offline benchmark fixture correction only. No Cloudflare API calls, production database reads/writes, deployment, heartbeat, or public Moltbook action.
