# Rusty D1 hot-path query-plan review

**Reviewed:** 2026-12-30 01:56 UTC  
**Scope:** Rusty's production D1 database only. No other database was queried.  
**Method:** read-only `EXPLAIN QUERY PLAN` against production plus offline SQLite plans using the checked-in migrations. The live EXPLAIN calls reported zero D1 rows read and zero rows written.

## Account headroom at review time

Cloudflare D1 Insights for 2026-12-30 00:00–01:56 UTC reported 134,945 rows read, 1,686 rows written and 1,436 queries for Rusty's production database. The database size was 147,091,456 bytes. This is a small fraction of the published Free daily allowance; it is not a reason to spend the remaining allowance casually.

The live schema confirms the existing research, runtime, pending-notification, action-parent, pending-usage and community-reservation indexes from migrations 0007–0008 are present.

## Five remaining hot paths

| Path | Live/offline plan evidence | Assessment |
|---|---|---|
| Public-comment history qualification | Uses `idx_rusty_runtime_type_created_id` for ordered action-intent reads and the runtime primary key for each action-outcome join. | Indexed and bounded by the requested recent-comment limit. No extra index justified from current evidence. |
| Dynamic 72-hour discussion selection | Uses `idx_rusty_research_kind_created_id` with `kind=? AND created_at>?`. The score/freshness ordering uses a temporary sort. | The 72-hour cutoff is applied through the index before JSON eligibility checks; the remaining sort is over the bounded fresh candidate set. No migration justified. |
| Held-job recovery | The live plan uses `idx_rusty_runtime_jobs_priority_due` with only `record_type=?`; it does not narrow the scan by `state='held'`. | A state-specific partial index is justified. |
| Pending public-action submissions | The live plan uses the runtime primary key with only `record_type=?`, then sorts by a priority expression. It does not narrow the initial scan by pending submission state. | A pending-state partial index is justified to reduce the candidate set before joins/sort. |
| Pending usage-reservation recovery | Uses `idx_rusty_usage_pending_created` and the runtime primary key for owner-job lookups. | Already indexed; no migration justified. |

The open-job queue also uses `idx_rusty_runtime_jobs_priority_due` and the action-parent index for its correlated intent/outcome checks. Its fairness CASE expression still requires a temporary sort for later ordering terms, but the query is not a full-table scan. This is retained as a monitored cost risk rather than adding a speculative schema field.

## Proposed separate schema change

Migration `0010_d1_recovery_path_indexes.sql` adds only:

1. `idx_rusty_runtime_held_jobs_due`: a partial index for held jobs, ordered by priority and due time.
2. `idx_rusty_runtime_pending_action_submissions`: a partial index for the three pending submission states, ordered by creation time.

Offline SQLite `EXPLAIN QUERY PLAN` using the existing migration schema confirms these indexes change the held recovery access path to `record_type=? AND state=?`, and the pending-submission access path to `record_type=? AND state=?`. The other three paths already use their intended indexes.

This migration is deliberately separate from the production Worker release: `.github/workflows/deploy-live-release.yml` explicitly rejects any PR that changes migration files. It must be reviewed and applied as a separate controlled D1 schema operation. It does not create a database, touch any other project's database, or alter application data.

## Safety and application gate

- No production schema was changed during this review.
- The migration must not be added to the consolidated Worker release PR.
- Before applying it, re-check account-wide D1 usage and confirm sufficient remaining Free read/write headroom for index creation.
- Apply only to Rusty's production database, record the UTC timestamp and result, then verify both index definitions using read-only `sqlite_master` inspection.
- Do not use synthetic heartbeats, public Moltbook actions, or other databases for validation.
