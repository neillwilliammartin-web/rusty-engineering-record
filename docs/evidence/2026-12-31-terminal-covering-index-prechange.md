# Terminal candidate covering-index projection — pre-change audit

**Recorded:** 2026-12-31T03:31:12Z UTC  
**PR:** #1611  
**Reviewed head:** `f43d138b4804ea44a813403d88eeffb9031d0acc`

## Finding

The terminal candidate CTE selects `record_id,created_at,updated_at`, but only `record_id` is consumed by downstream CTEs. The supporting partial index from migration 0013 contains `updated_at,record_id` and is ordered exactly as the terminal window requires. Selecting only `record_id` should permit a covering-index read and avoid fetching up to 2,001 table rows. The current query-plan assertion requires the ordinary index label and would reject the more efficient covering-index label.

## Planned correction

Project only `record_id` from the indexed terminal candidate window. Allow the local query-plan assertion to accept either `USING INDEX` or `USING COVERING INDEX`, while still requiring the exact index and updated-at range constraint. Keep the 2,001-row overflow sentinel and source ordering unchanged. Fresh offline CI must prove the exact SQLite plan.

## Migration status correction

Supporting migration 0013 was merged by PR #1635 at 2026-12-31T03:28:47Z UTC. It has not been applied to production; the reviewed manual workflow remains a separate approval gate.

## Safety

Repository source/test/documentation only. No production D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.
