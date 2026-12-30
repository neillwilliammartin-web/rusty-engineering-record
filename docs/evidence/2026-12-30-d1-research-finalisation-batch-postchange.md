# Research discovery finalisation batch admission — post-change record

**Recorded:** 2026-12-30T14:39:01.872Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Read-back head:** `0dd704fdfcc8f57b5b022807f555d70ef77c56b6`  
**Source blob:** `424f2bbe450eed0a7b029ef4ca690d4a0fa6e0a7`  
**Test blob:** `6a3cc104115350c725b9bf253003b939e8c897cb`

## Change verified

- Added exact catalogue entries for the finalisation-record upsert, discussion-schedule upsert, bounded source-range cleanup and discovery-plan cleanup.
- The finalisation record validator checks the fixed record identity/kind/lane, matching heartbeat subject, canonical timestamps and JSON payload identity.
- The source cleanup validator requires the exact `discussion-source:<heartbeatId>:` lower bound and its U+FFFF upper bound. The plan cleanup validator requires the matching discovery-plan ID.
- The repository enforces the exact four query IDs and their existing order before submitting the batch.
- Production metered D1 uses `batchAdmitted`, which validates every statement before preparing the first provider statement. Local direct-D1 adapters validate the complete batch against the local catalogue before preparing statements.
- Added regression tests proving a malformed fourth member results in zero provider prepare calls and that the repository uses all four admitted statements in the required order.

## Remaining scope

This closes the discovery finalisation batch only. Other generic research selectors, research-record writes/claims, learning-record reads/writes, and community reservation INSERT/shared aggregate paths remain under review. The universal D1 pre-execution guard is not complete.

## Validation status

Source and test changes were read back from GitHub. Exact-head CI for this final evidence-bearing commit has not yet been checked; no test pass is claimed here.

## Safety

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains a draft and unmerged.
