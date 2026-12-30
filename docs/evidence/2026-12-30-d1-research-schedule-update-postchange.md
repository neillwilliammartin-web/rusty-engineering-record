# Research schedule update admission — post-change record

**Recorded:** 2026-12-30T14:35:49.252Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Read-back PR head:** `fc6b3e78d61ff4112cc697c854934627554334c4`  
**Source blob:** `c520a7e48476a991c1f2acaecee9f63afe7c2b2b`  
**Test blob:** `829782697de67cb1d25f905e7acf137c90bffbb9`

## Change verified

- Added exact query ID `research-schedule-by-name-update` for the schedule INSERT/UPSERT SQL.
- Admission requires exactly two bindings: a non-empty schedule name up to 80 characters with no ASCII control characters, and a canonical ISO UTC timestamp.
- Routed `setSchedule` through `prepareAdmitted(...).run()`; no generic SQL string is passed to D1 for this operation.
- Added provider-call-counter tests for empty, control-character, overlength and invalid timestamp bindings. Invalid inputs must be rejected before provider prepare.
- The test also invokes the repository's `setSchedule` method through the metered wrapper, proving that the repository uses the admitted operation.

## Remaining scope

This closes only the research schedule update path. Generic research selectors, learning-record reads/writes, research-record writes/claims and the four-statement discovery-finalisation batch still need catalogue coverage and exact SQL/bind review. The universal D1 pre-execution guard is not complete.

## Validation status

The patch and evidence have been read back from GitHub. Exact-head CI has not yet been inspected for this final evidence-bearing head; no test/CI pass is claimed here.

## Safety

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains a draft and unmerged.
