# Removal of obsolete unrestricted heartbeat D1 helpers — pre-change audit

**Recorded:** 2026-12-30T19:26:27.626Z UTC  
**PR:** #1611  
**Reviewed branch:** `fix/rusty-d1-governor-20261230`

## Finding

After migrating the heartbeat repository's operational reads and writes to query-ID admission, the local generic `firstBounded(sql,...values)`, `all(sql,...values)` and `run(sql,...values)` helper declarations remain in `createD1HeartbeatRepository()`. A source scan finds no remaining call sites for these helpers.

Keeping unused unrestricted helpers makes future accidental bypasses easier and obscures the actual admission boundary. The active `allAdmitted()`, `firstAdmitted()`, `runAdmitted()`, `insert()` and `replace()` helpers already cover current repository operations.

## Planned correction

Remove only the three unused generic helper declarations. Do not change active SQL, query IDs, D1 statement ordering, or repository semantics. Re-run source CI and offline CPU profile after the removal.

This does not claim that all D1 operations across every repository are universally admitted; each repository and the shared metered wrapper still require exact-source review.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
