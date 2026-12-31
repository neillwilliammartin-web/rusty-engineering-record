# Terminal-job query-plan fixture alignment — pre-change audit

**Recorded:** 2026-12-31T03:25:00Z UTC  
**PR:** #1611  
**Reviewed source head:** `6cb3ca22f0457f81d655d518e1bdb5227d977f09`

## Finding

The query was changed to begin with a materialized `terminal_job_candidates` CTE, but the query-plan test still captured only SQL beginning with `WITH owner_candidates`. It therefore no longer captured the actual query. A second regression searched for `WITH owner_candidates` and had the same stale prefix assumption.

The local Worker restart integration fixture still applied only migrations 0010–0012. The candidate SQL forces migration 0013's partial index, so the isolated Worker test must install the exact local-only index mirror too.

## Planned correction

Capture the query by its stable `owner_candidates(record_id) AS` CTE marker, regardless of earlier CTEs. Require the plan to materialize the terminal-job candidate window and use `idx_rusty_runtime_terminal_jobs_updated`. Apply the exact test-only 0013 index SQL to the isolated local Worker D1 after fixtures 0010–0012.

## Safety

Repository-only test/evidence change. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.
