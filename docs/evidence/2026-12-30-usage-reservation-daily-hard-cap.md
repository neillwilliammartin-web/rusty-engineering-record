# Daily usage-reservation ledger hard cap

**Pre-change audit:** 2026-12-30T05:35:13Z UTC  
**Candidate:** PR #1611, current head `750c730d756f1e5574a6bbaf7081eb15b6e3e040`  
**Scope:** Offline source and test changes only. No live Cloudflare/D1 call, migration, Worker deployment, Workflow trigger, synthetic heartbeat or Moltbook action.

## Evidence read before change

- `src/persistence/d1-heartbeat-repository.js`: the only production `INSERT INTO rusty_usage_reservations` is inside `reserveUsage()`.
- `src/content/ai-writing-service.js`: primary writing, independent critic and generic accounted AI runner all obtain a durable usage reservation before calling Workers AI.
- `src/worker/runtime-factory.js`: runtime resource chains have a maximum depth of three (AI child → shared AI pool → aiNeurons; ordinary comment → commentReplyAttempts).
- `migrations/0003_persistent_heartbeat_runtime.sql`: existing `idx_rusty_usage_day_status(day_utc,status)` and `rusty_runtime_records` primary key support a bounded day count and one durable counter row per day.
- `src/persistence/d1-usage-meter.js`: row counts are recorded only after the D1 operation, so a separate pre-query ledger ceiling is needed for the daily JSON aggregation.

## Pre-change finding

AI Neuron reservations can be settled at zero, so the daily Neuron limit does not bound reservation-row count. The 179 planned AI calls are not an enforced maximum. Same-day usage aggregates expand `chain_json` with `json_each` and can scan every usage reservation row for that day, including released history.

## Planned correction

Add a monotonic daily counter in the existing `rusty_runtime_records` table. On first use for a UTC day, initialise it from at most 1,001 existing usage rows using the existing day/status index; then atomically increment it in the same D1 batch. Deny before the reservation aggregate runs when the count reaches 1,000. Never decrement for settlement or release. This bounds all usage-reservation rows (AI and public-action reservations) per UTC day. Explicitly reject resource chains deeper than three so JSON expansion is also bounded.

The 1,000-row ceiling is above the planned workload (179 AI calls plus up to 144 public comment/reply attempts and other resource reservations) while providing a hard cap. If the counter cannot be read, initialised or incremented, fail closed before creating a reservation or invoking AI.

## Expected bound

At most 1,000 usage reservation rows per UTC day × at most 3 chain entries = 3,000 `json_each` rows per daily aggregate. The one-time initialisation reads at most 1,001 existing reservation IDs. The counter is monotonic, so failed/released attempts still consume the ceiling.


## Post-change evidence — 2026-12-30T05:36:11Z UTC

- Added a monotonic `usage_reservation_daily_count` row in the existing `rusty_runtime_records` table; no migration is required.
- First use for a UTC day counts at most 1,001 existing reservation IDs using `idx_rusty_usage_day_status`; 1,001 is retained as the overflow value, so pre-existing over-cap history fails closed.
- A two-statement D1 batch initialises the counter if absent and atomically increments it only while the count is below 1,000. The reservation INSERT and its JSON aggregate are not reached if the counter cannot advance.
- Counter is never decremented on settle/release. This bounds every usage reservation row, including failed/released history, at 1,000 per day.
- `reserveUsage()` now rejects resource chains deeper than three before incrementing the counter.
- Added offline tests for 999 existing released rows plus one final permitted reservation, denial after the 1,000th row, 1,001-row pre-existing overflow, and over-deep chain rejection.
- Source commit: `8d35d1a805250ab71cdc00dfca50397c739d1506`; test commit: `eafab1a35f8f3d495b9c26fc19ff26a42790e715`; limit-constant cleanup: `612aac173f2c1f038dcaad3b6748e4c73cbe6cbf`.
- CI and the exact query-plan result are pending. This is candidate-only. No live D1 operation, migration, Cloudflare call, Workflow trigger or public Moltbook action occurred.


## Additional test-fixture correction — 2026-12-30T05:44:27Z UTC

The offline CPU profile exposed six fault-injection D1 wrappers in `tests/persistence/d1-heartbeat-runtime.test.js` that wrapped `createD1()` but did not forward its new atomic `batch()` method. Added `batch(statements) { return baseDb.batch(statements); }` to all six wrappers so they preserve transaction semantics while retaining their injected read/write failures. Test-only commit: `5d0140de5a6006d6ea7559ab5ebce66bc2d79dfc`. The earlier CPU run remains failed; exact-head rerun is required. No production fallback or non-atomic path was added.


## Batch-wrapper syntax correction — 2026-12-30T05:46:14Z UTC

The next offline CPU run caught a JavaScript syntax error in the six forwarding wrappers: the new `async batch()` method lacked the comma after the preceding `prepare()` method. Added the separators and verified all six wrapper occurrences have valid object-method separation. Test-only correction commit: `85f5aa665e1ca874bd325f0e0a3b71345ff079ea`. The prior CPU run remains failed; exact-head rerun is required.


## Superseding current workload limit — 2027-01-01T15:37Z UTC

The 179-call workload in the original dated sections above is historical and is not the current candidate configuration.

At current PR #1675 source head `f216529e7344f42ce3b87cf5f7363b3d0ed8121b`:

- `src/domain/ai-invocation-limits.js` sets `AI_DAILY_INVOCATION_LIMIT = 189`.
- The `AI_DAILY_WORKLOAD` call allowances in `src/worker/runtime-factory.js` sum to 189.
- The monotonic per-UTC-day counter is consumed in the same reservation admission transaction before the provider call and is not refunded by zero-Neuron settlement, release, timeout or provider failure.
- The source/workload alignment is enforced by regression tests; exact-head Source CI is still running at the time of this note.

Use **189 AI invocations/day** as the current candidate limit. The separate general usage-reservation ceiling remains 1,000 attempts/day. This source correction does not prove the full live Rusty AI workload or provider Neuron headroom; those remain separate release gates.
