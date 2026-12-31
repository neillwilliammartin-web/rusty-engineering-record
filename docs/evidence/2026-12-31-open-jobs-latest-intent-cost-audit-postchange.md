# Open-job recovery query — latest-intent cost audit (post-change)

**Recorded:** 2026-12-31T02:52:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact validated source/documentation head:** `0de8397717d7df623f23a3405750d1918e68cff4`

## Repair

- The 5,001-row candidate job window remains forced through `idx_rusty_runtime_jobs_priority_due`.
- A materialized `latest_intents` CTE now computes at most one latest intent ID for each candidate owner, using `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)` in descending attempt order.
- The query joins only that one intent to its outcome by the runtime-record primary key. Held recovery, completed thread-participation recovery and priority ordering all reuse the same latest-intent result.
- `savePublicActionIntent()` now rejects a retry if its work profile changes or its attempt number is not strictly greater than every prior attempt. The existing 1,001-row overflow guard and confirmed-not-visible/retryable prerequisite remain in place. Exact duplicate IDs/idempotency keys still return through the existing idempotent path before this guard.

## Regression coverage

- Added a 1,000-attempt completed thread-participation history with the final outcome uncertain; `listOpenJobs()` must still return the owner.
- The test captures the exact SQL and runs local `EXPLAIN QUERY PLAN`. It requires the 5,001-job index, materialized latest-intent CTE, parent/attempt index lookup and primary-key outcome lookup; it rejects full scans of intent/outcome history.
- Added a retry test proving duplicate attempt numbers are rejected while a valid next attempt remains admissible after the prior attempt is confirmed not-visible and retryable.
- Local SQLite plan reproduction shows one indexed latest-intent lookup per candidate owner and one primary-key outcome lookup; no all-history intent/outcome scan. The final sort is over the finite candidate window.

The existing 30,006 read declaration remains above the reviewed 5,001 candidate rows plus bounded per-owner intent/outcome lookups. It is not reduced in this patch.

## Validation and safety

- All six required workflows completed successfully on exact head `0de8397717d7df623f23a3405750d1918e68cff4`:
  - Rusty source CI: run `52889587534` — success.
  - Rusty fast PR feedback: run `52889587463` — success.
  - First-pass writing regression: run `52889587461` — success.
  - Offline verification regression: run `52889587520` — success.
  - Offline candidate CPU profile: run `52889587440` — success (diagnostic only).
  - Independent Cron wake watchdog: run `52889587447` — success.
- The earlier superseded runs were cancelled by newer commits and are not counted as validation.
- No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.
