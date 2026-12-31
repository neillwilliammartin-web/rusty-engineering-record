# Research discovery empty-window regression assertion — post-change

**Recorded:** 2026-12-31T03:08:10Z UTC  
**PR:** #1611  
**Test correction commit:** `4a372bc4f88b8055e012980690ccb885dced71d3` and follow-up `297e370d73fdb76739d180ac161996b5bc160d93`

## Change

Updated the no-candidate branch of `discussion discovery query windows use the indexed kind/created history path` to expect the zero-row constant projection rather than the former table-backed `AND 0` query. The test now requires zero research-table scan steps in both variants, while retaining three/four active composite-index search assertions and exact 2,001-row bindings.

## Validation

Fresh exact-head CI for `297e370d73fdb76739d180ac161996b5bc160d93` is running. Offline verification has passed; source CI, fast feedback, CPU diagnostic, Cron watchdog and first-pass writing checks are pending at the time of this record. Do not treat the earlier CPU diagnostic failure as current-head evidence.

## Safety

Test-only change. No production schema, D1 data or Worker runtime behaviour changed. No live Cloudflare/D1 query, deployment, production Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.
