# Research lane-query cost audit — pre-change record

**Recorded:** 2026-12-30T13:02:40Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed head:** `ea3a6dde6cf4980c2185b7c467d6901dc163782d`

## Finding

`src/research/d1-research-repository.js` exposes `listResearchRecords({ kind, lane, limit })`. The returned row count is capped at 2,000, but the current SQL applies both equality filters directly to `rusty_research_records` and orders by `created_at DESC, id DESC`.

The deployed schema has:
- `idx_rusty_research_kind_created_id(kind, created_at DESC, id DESC)`
- `idx_rusty_research_lane_created(lane, created_at DESC)`

It has no composite index for `kind + lane`. A current caller in `src/research/research-cycle.js` requests `{ kind: 'rss-item', lane: 'rusty_self', limit: 100 }`. The planner can use the kind index and filter lane while walking every row of that kind; the LIMIT bounds returned rows, not the candidate scan. This is a genuine missing scan ceiling.

## Planned candidate-only correction

For the combined `kind + lane` case, materialize a source window from the existing kind/created index, capped at 2,001 rows. Return the source-window count alongside the filtered rows. If the sentinel row shows more than 2,000 source candidates, reject with a stable overflow error before returning a potentially incomplete result. The CTE keeps the actual filtered query inside the same 2,001-row window, so a concurrent insert cannot make that query walk an unbounded history.

Keep all other query shapes unchanged. Add offline tests for the indexed query plan, correct lane filtering/order, and fail-closed overflow even when none of the newest source candidates match the requested lane.

## Schema and production safety

Do not add a migration to PR #1611: the repository's release rules separate production D1 schema changes from Worker source releases. Do not apply a D1 migration or call Cloudflare production APIs. The correction uses the existing deployed kind/created index and changes only the Worker repository query.

## Validation baseline

At this recorded point, PR #1611 is open and draft. On exact head `ea3a6dde6cf4980c2185b7c467d6901dc163782d`, Rusty source CI, independent Cron wake watchdog, first-pass writing regression and offline CPU profile had completed successfully; fast PR feedback was still in progress. This is not a full-green release claim.
