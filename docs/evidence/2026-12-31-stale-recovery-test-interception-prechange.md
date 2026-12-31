# Stale recovery test interception — pre-change audit

**Recorded:** 2026-12-31T03:29:53Z UTC  
**PR:** #1611  
**Reviewed head:** `c155a1a26b9ee7728ca33c4652a41d74cf8a9858`

## Finding

The full offline suite exposed that two stale-recovery tests replaced `f.db.prepare` after `createD1HeartbeatRepository` had already captured the adapter method. The repository therefore continued using the original adapter function and the test wrappers never observed the target query. The assertions failed with “query must execute”, even though the inspection result itself was correct.

The correct observation point is the underlying in-memory SQLite `DatabaseSync.prepare` method. The adapter calls that method dynamically when executing a statement, so intercepting it captures the actual SQL and the arguments passed to the native statement.

## Planned correction

Add a narrowly filtered raw-database capture helper. Capture only `terminal_job_candidates AS MATERIALIZED` when its native `all()` method executes, and preserve the exact SQL and bound values for the local EXPLAIN plan. Apply it to both stale-recovery plan tests. Do not change production SQL or weaken any plan assertions.

## Safety

Repository-only test/evidence change. No production D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.
