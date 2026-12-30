# Read-only daily usage aggregate overflow guard

**Pre-change audit:** 2026-12-30T05:41:09Z UTC  
**Candidate:** PR #1611, head `4ef93a57bce1415128f00eb2fb58f30d6a660165`  
**Scope:** Candidate-only source/test change. No production D1, Cloudflare, Worker, Workflow or Moltbook action.

## Evidence read

- `src/persistence/d1-heartbeat-repository.js`: `getBudgetSnapshots`, `getBudgetSnapshot`, `getAiUsageReport`, `getSharedCommentReplyBudgetSnapshot`, `reserveUsage`.
- `src/persistence/d1-heartbeat-runtime.js`: `readHeartbeatResourceSnapshot` calls the batched budget reader and AI usage report before heartbeat work.
- `migrations/0003_persistent_heartbeat_runtime.sql`: `idx_rusty_usage_day_status(day_utc,status)`.
- `docs/evidence/2026-12-30-usage-reservation-daily-hard-cap.md`: the monotonic 1,000-row/day reservation counter and three-entry chain cap.

## Pre-change finding

The new counter prevents new usage reservations once the day reaches 1,000, but read-only daily aggregate methods still queried the entire day ledger directly. If legacy/out-of-band history already contained more than 1,000 rows before the counter was initialised, those aggregate queries could still read and JSON-expand an unbounded set.

## Planned correction

Before each day-wide usage aggregate, read at most 1,001 reservation IDs through the existing day/status index. If the 1,001st sentinel is present, throw a typed overflow error before executing the aggregate. Apply this guard to batched and per-bucket budget snapshots, AI usage reporting and the shared comment/reply snapshot. The check is cached only within one repository instance/day; the durable counter separately limits new writes.

This is an explicit bounded preflight read, not a claim that the provider's live query plan has been verified. The release process must not run old in-flight Workflow versions that can bypass the new durable counter while the cache is in use.


## Post-change evidence — 2026-12-30T05:41:54Z UTC

- Added `assertDailyUsageReservationWindow(dayUtc)`: reads at most 1,001 IDs through `idx_rusty_usage_day_status`, then fails with `daily-usage-reservation-history-overflow` if the sentinel exists.
- The guard runs before `getBudgetSnapshots`, `getBudgetSnapshot`, `getAiUsageReport`, `getSharedCommentReplyBudgetSnapshot` and `reserveUsage`. A successful check is cached only for that repository instance and UTC day; the monotonic counter separately bounds new writes.
- Added an offline regression seeding 1,001 legacy/released rows and asserting all four read-only aggregate methods reject before their full-ledger SQL executes.
- Source commit: `efb19fbee534e999f93ddcc537b7736e362be66d`; regression commit: `0e13ee4b11a695aea156a5dd4151ed639975ad18`.
- Exact-head CI and query-plan results remain pending. The preflight does not prove production EXPLAIN; the deployment gate must also ensure no old in-flight Workflow can bypass the new counter while the per-instance validation cache is in use.
- No live D1 call, migration, Worker deployment or public action was performed.
