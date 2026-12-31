# Generic heartbeat D1 helper removal — post-change evidence

**Recorded:** 2026-12-30T19:27:58.616Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `ec5f34d8a389127895968d41f39b0fda824785e7`

## Change verified

Removed the unused generic `firstBounded(sql,...values)`, `all(sql,...values)` and `run(sql,...values)` helper declarations from `createD1HeartbeatRepository()`. No active call sites remained when the pre-change audit was recorded.

The active repository paths use `allAdmitted()`, `firstAdmitted()` and `runAdmitted()`. The fallback paths first validate through the local catalogue; production metered D1 uses `prepareAdmitted()`. Ordinary metered `prepare(sql)` now independently requires exact-SQL catalogue admission before provider prepare.

## Validation boundary

This is source cleanup only. Exact-head Source CI and the full workflow set must still pass before acceptance. No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
