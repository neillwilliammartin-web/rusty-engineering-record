# Terminal-job updated-at index — pre-change audit

**Recorded:** 2026-12-31T03:16:00Z UTC  
**Related Worker candidate:** PR #1611  
**Reviewed candidate head:** `dad49d136c7abdbe1a5a413492df35b45cc15447`

## Finding

The stale-run recovery query selects terminal jobs whose `updated_at` falls within the expired heartbeat. The existing runtime indexes do not include `updated_at` for held/completed/failed jobs. The exact local SQLite plan therefore uses the broad `idx_rusty_runtime_type_created_id` index on `record_type='job'` and filters `updated_at` after reading historical job rows. A final `LIMIT 2000` does not bound the number of source rows examined.

## Proposed schema correction

Add one partial index:

```sql
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_terminal_jobs_updated
  ON rusty_runtime_records(updated_at ASC, record_id ASC)
  WHERE record_type = 'job'
    AND state IN ('held', 'completed', 'failed');
```

The Worker query must use this index with the matching partial predicate, `updated_at >= runStartedAt`, ascending updated-at order, and a 2,001-row overflow sentinel. The query-cost catalogue and exact SQLite plan regression must account for the index seek and all subsequent latest-intent/outcome lookups.

## Production approval boundary

This PR only prepares the migration and a manual-only, hash-pinned apply workflow. The workflow requires the owner actor and exact phrase `APPLY RUSTY D1 MIGRATION 0013`. It must not run automatically on merge. Migration 0013 has **not** been applied or approved for application. Fresh account-wide D1 headroom evidence and explicit owner approval are required before dispatch.

No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.
