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
