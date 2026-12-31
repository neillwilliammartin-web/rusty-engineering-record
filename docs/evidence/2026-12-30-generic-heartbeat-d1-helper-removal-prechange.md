# Generic heartbeat D1 helper removal — pre-change audit

**Recorded:** 2026-12-30T19:26:14.260Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

A repository-wide scan after the due-job selector, usage-reservation insert, event/report writes and batched event insert migrations finds no remaining call sites for the heartbeat repository's generic `firstBounded(sql,...values)`, `all(sql,...values)` or `run(sql,...values)` helpers.

The helpers themselves still call ordinary `db.prepare(sql)`, which is a bypass surface if a future repository method uses them. Production ordinary prepare is now guarded by exact-SQL catalogue admission, but retaining unused generic helpers invites a future regression and makes source audits less clear.

The only remaining direct `db.prepare()` references in the heartbeat repository are the deliberate fallback paths that first call the local catalogue's `admit(queryId, values)`; production metered D1 uses `prepareAdmitted()` directly.

## Planned correction

Remove only the three unused generic helper definitions. Preserve the admitted helper functions, their fallback catalogue admission and all repository behaviour. Re-scan the file and run exact-head Source CI.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
