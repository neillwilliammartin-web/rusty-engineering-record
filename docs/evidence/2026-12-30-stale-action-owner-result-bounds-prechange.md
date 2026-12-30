# Stale-run action owner and intent result bounds — pre-change audit

**Recorded:** 2026-12-30T19:03:39.382Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact candidate head:** `78dfba25f9cd1d165c826431138273cdbd15aa76`

## Finding

`inspectStaleRun()` builds the `action_owners` CTE from five individually bounded sources: running-job IDs, recent queued/deferred intent owners, usage-reservation owners, community-reservation owners, and recent terminal-job owners. Each source is capped or validated at 2,000, so the combined distinct owner set can reach 10,000. The current SQL has no global owner-count sentinel.

The final join then returns every matching `action_intent` row for those owners, with no final result limit. A single owner can have a large historical attempt list; the existing per-owner intent-history guard is not a global cap on this multi-owner recovery query. The query also applies a global `ORDER BY`, which can force work over the full joined result before the caller receives any rows.

The existing owner-first parent-index query-plan regression is useful, but it does not prove a total owner ceiling or a maximum number of returned intent rows.

## Planned correction

- Retain the five existing owner sources and their existing bounds; do not broaden the discovery or recovery scope.
- Add a global owner-count sentinel and restrict actual owner expansion to at most 2,001 IDs. If the distinct owner count exceeds 2,000, return an explicit overflow result and keep the lease held.
- Cap matching action-intent rows at 2,001. If more than 2,000 are found, return an explicit overflow result and keep the lease held.
- Remove the global ordering from the capped recovery query if it forces an unbounded sort. Recovery semantics do not depend on chronological order; all rows are consumed as a set. Preserve per-owner indexed lookups and GET-only recovery.
- Add offline regressions for both owner-set overflow and per-intent result overflow, and retain the existing EXPLAIN QUERY PLAN assertions for parent-index use.
- Verify overflow cannot be mistaken for an empty result or allow stale-lease release.

## Validation boundary

The exact candidate head above passed Source CI, first-pass writing regression, independent Cron watchdog and offline CPU profile. Those results precede this proposed patch and will not validate it. Re-run all required checks against the new exact head.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. CPU acceptance remains observe-only before deployment; the strict below-10-ms Cron and direct Workflow-step requirement must be measured from natural production heartbeats after an authorised deployment. No automatic rollback.
