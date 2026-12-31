# Terminal-job updated-at index — migration 0013 pre-change audit

**Recorded:** 2026-12-31T03:13:00Z UTC  
**Related Worker candidate:** PR #1611  
**Production base:** `main` at `4f408f9d0248446e25ec386ffdc1b3215f2ee626`

## Finding

The stale-run recovery query selects held/completed/failed jobs whose `updated_at` is at or after the expired run's start time. The available production indexes do not include `updated_at` for those terminal job states. The exact local SQLite plan therefore uses the broad runtime created-at index by `record_type` only and may walk historical job rows before applying its 2,000-row result cap. A finite output limit is not a finite source-read bound.

The queued/deferred current-run intent path is separate: it deliberately uses the `record_type,created_at` index to find intents created during the current heartbeat. It is not the terminal-job scan described here.

## Planned schema correction

Add one partial index:
`idx_rusty_runtime_terminal_jobs_updated(updated_at DESC, record_id DESC)`
for `record_type='job' AND state IN ('held','completed','failed')`.

The Worker query will use the index for its `updated_at >= ?` range and deterministic newest-first order, with a 2,001-row overflow sentinel. If the source window exceeds 2,000 rows, stale recovery must fail closed and must not release the lease. The migration is separate from PR #1611's Worker source release.

## Production safety

This is a candidate-only migration file. It is not being applied. Production application requires a separately reviewed manual-only workflow, a fresh explicit owner approval and current account-wide D1 headroom evidence. No production D1 query, migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
