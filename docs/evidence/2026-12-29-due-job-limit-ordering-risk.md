# Due-job bounded selection ordering risk

**Checkpoint:** 2026-12-29 22:45 UTC  
**Scope:** Offline source review only. No production or Cloudflare activity.

## Finding

`listDueJobs(at, limit)` currently applies SQL `ORDER BY priority, COALESCE(scheduled_at,created_at), record_id LIMIT ?`, then maps the selected rows and re-sorts them in memory so fresh work precedes recovery within each priority band.

The in-memory comparator is correct for the rows it receives, but it cannot reorder rows that SQL's LIMIT has already excluded. Therefore, if more than `limit` older recovery rows share a priority band with newer fresh rows, SQL can fill the entire bounded result with recovery rows before the fresh-before-recovery comparator runs. The final in-memory sort cannot restore the omitted fresh rows.

## Evidence basis

- Direct source review of `src/persistence/d1-heartbeat-repository.js:listDueJobs`.
- The method explicitly documents that the bounded result is re-ordered in memory.
- Existing regression at the top of `tests/persistence/d1-heartbeat-repository.test.js` proves fresh-before-recovery only when both rows fit inside the SQL limit. It does not cover a recovery-heavy prefix larger than the requested limit.
- This is a source-level correctness risk, not a demonstrated production incident. No live data or production behavior was inspected.

## Next validation

Add a deterministic regression with more older same-priority recoveries than the requested limit and later fresh queued work. Confirm actual repository output. Then choose a bounded selection design that preserves freshness priority without weakening exact recovery identity, GET-only protections, query cost, or the existing index-plan requirement. Candidate approaches must be benchmarked; do not blindly remove the SQL limit or introduce an unbounded scan.

No source or migration change made in this checkpoint.
