# Research phase profile and timing regressions — pre-change audit

**Recorded:** 2026-12-30T18:13:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate head:** `0b08d87f9e774781258deb184a1853853bf33282`

## Evidence

The exact-head offline CPU workflow completed the isolated component profiles successfully, then failed in the full offline heartbeat path: 145 tests, 139 passed and 6 failed.

Three explicit research-phase tests expected profile A/B from the scheduled slot, but `runResearchCycleOnce()` still had the superseded fallback mapping of :10 to A and :40 to B. The production Cron and canonical operator instructions are :15 for Profile A and :45 for Profile B. The normal `runHeartbeat()` path already resolves :15/:45 correctly; the separate durable research-phase path did not.

Two further fixture defects were confirmed:
- The live-finish-time test sets its finish time to 23:11:27 after starting at 23:15:47. The clock helper intentionally never moves backwards, so the expected value cannot occur. Keep the :15 scheduled slot and make the simulated finish time later than the start.
- The continuation test labels a :15 wake as Profile B. That conflicts with the canonical :15 Profile A / :45 Profile B mapping; move the B wake fixture to :45 and keep its profile assertion.

## Planned correction

1. Change only the durable research-phase fallback from :10/:40 to :15/:45.
2. Correct the two inconsistent test fixtures above.
3. Preserve explicit profile conflict rejection, continuation idempotency, profile completion semantics and all public-action safeguards.
4. Run the targeted heartbeat-engine tests, then rerun exact-head source CI, offline CPU profile, first-pass writing and Cron watchdog.

## Safety

Offline source and fixture correction only. No live Cloudflare read/write, production D1 operation, deployment, heartbeat, Moltbook public action, challenge replay or manual Workflow action.
