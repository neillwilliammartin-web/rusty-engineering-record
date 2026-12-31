# Recoverable held-job SQL constant initialization — pre-fix audit

**Recorded:** 2026-12-30T18:45:06.166Z UTC  
**PR:** #1611  
**Reviewed head:** `f1b6fe0006cdd4526452666269e2845655ae8a04`

## Finding

The new `HEARTBEAT_RECOVERABLE_HELD_JOBS_READ_SQL` constant interpolates `RECOVERABLE_HELD_JOB_KINDS` and `RECOVERABLE_HELD_JOB_REASONS` at module initialisation time. Those exported arrays are declared later in the same module, so the constant would access them in the temporal dead zone and cause module import to fail.

## Planned correction

Move only the SQL constant below both immutable array declarations. Keep the catalogue entry and query callsite unchanged. Verify module load and exact-head CI before treating the change as valid.

No production D1, Cloudflare API, Worker deployment, Workflow dispatch or Moltbook action.
