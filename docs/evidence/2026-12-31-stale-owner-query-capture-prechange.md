# Stale-owner query capture predicate — pre-change audit

**Recorded:** 2026-12-31T03:29:11Z UTC  
**PR:** #1611  
**Reviewed head:** `cb05e852292d77af00e6afc3ef0aaae03846dabf`

## Finding

Two full-suite query-plan tests still identify the stale-owner SQL using the old `owner_candidates(record_id) AS` CTE prefix. The production query now begins with the materialized `terminal_job_candidates AS MATERIALIZED` CTE. As a result, those tests fail to capture the query and do not reach their EXPLAIN assertions. The separate bulk-state parameter-index assertion has already been corrected to parameter zero.

## Planned correction

Change both test capture predicates to match the exact leading materialized terminal-candidate CTE. This changes only test instrumentation; production SQL and behavior remain unchanged.

## Safety

Repository test/evidence only. No production D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.
