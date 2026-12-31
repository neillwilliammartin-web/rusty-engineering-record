# Shared comment/reply snapshot — index-plan audit (post-change)

**Recorded:** 2026-12-31T02:43:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Source/test head:** `43b00cbedfd02cdc20df40e99b910cdd72675c97`

## Repair

- `savePublicActionIntent()` now rejects a retry when any retained prior intent for that job has a different `workProfile` (including a change between unknown and a named profile). This keeps profile attribution stable for the entire job retry history. The existing 1,001-row history sentinel still fails closed before a truncated history can be accepted.
- Both correlated profile lookups in the shared comment/reply budget snapshot now use `ORDER BY attempt_number DESC LIMIT 1`. The record-ID tie-break was unnecessary for profile attribution once ownership is immutable.
- The existing `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)` now supplies the descending latest-attempt order and can stop at the first matching row; no schema migration was added.

## Regression coverage

The existing shared-snapshot query-plan test now requires:
- all three community-ledger day/bucket/status index seeks;
- the day-scoped usage-reservation index;
- the job idempotency-key index;
- the action-intent parent/attempt index;
- no temporary B-tree for ORDER BY and no unindexed community-reservation scan.

A new retry regression proves that a job first assigned to Profile A cannot create its next intent under Profile B.

A local SQLite reproduction using the candidate table/index definitions confirmed that the revised query plan removes the temporary ORDER BY B-trees and uses the parent/attempt index for each correlated intent lookup. This is offline SQLite evidence only, not a live D1 measurement.

## Validation and safety

- Exact PR-head CI was queried immediately after the test commit; no new workflow run had appeared yet. The change is therefore **pending exact-head CI**, not declared test-passed.
- The prior six-green workflow result belongs to the earlier source head and does not validate this patch.
- No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
