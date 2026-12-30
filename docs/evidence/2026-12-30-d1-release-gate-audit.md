# D1 release-gate audit — 2026-12-30

**Recorded:** 2026-12-30T05:36:08Z  
**Candidate:** PR #1611 branch `fix/rusty-d1-governor-20261230`  
**Purpose:** distinguish existing controls from proven release gates. No live D1/Cloudflare calls were made.

## Confirmed existing controls

### Durable daily usage-reservation attempt counter

`src/persistence/d1-heartbeat-repository.js` already contains `reserveDailyUsageReservationSlot`:

- Durable counter row: `rusty_runtime_records`, record type `usage_reservation_daily_count`, keyed by UTC day.
- Initial count uses a day-indexed D1 query with `LIMIT 1001`.
- An atomic conditional UPDATE increments only while amount is below 1000.
- `reserveUsage` calls this before inserting a usage reservation and denies when it fails.
- This is a hard daily ceiling of 1000 usage-reservation attempts, independent of Neuron settlement amounts. It is not yet proven to be an AI-only invocation ceiling: all call paths must be audited to prove every Workers AI call goes through `reserveUsage`, and no direct AI binding call bypasses the accounted wrappers.
- The counter is durable but its initial backfill query uses `LIMIT 1001` and must fail closed on overflow. The current implementation counts rows returned by a subquery capped at 1001; inspect and test the exact initialization semantics and batch atomicity before claiming a complete AI ceiling.

### Post-query meter

`src/persistence/d1-usage-meter.js` wraps D1 `prepare`, `all`, `run`, `first`, `raw`, `batch`, `exec`, and `withSession`. It records row metadata after execution and marks missing metadata unknown. It has no SQL fingerprint or pre-execution cost gate. Therefore it does not prevent a costly query from executing.

## Unresolved database bounds

### Stale recovery

`inspectStaleRun` now uses 2,001-row candidate windows for unresolved usage and community reservations, with an overflow sentinel. Verify both candidate queries have the intended status-leading partial indexes in the deployed schema before relying on the bound. A result count of 2,001 must hold recovery and must not be truncated into a falsely complete reconciliation set.

### Community action aggregate

`getCommunityActionBudgetSnapshot` filters active statuses (`settled`, `pending`, `uncertain`) but performs an aggregate over all matching rows for the day without an explicit candidate cap/overflow sentinel. The domain daily limits are follow=3 and ordinary_comment=50. A total of 53 active reservations is only a valid proof if every writer is shown to pass through the atomic reservation method and cannot bypass those per-bucket limits. The current aggregate does not itself enforce or test that proof.

### Shared comment / usage aggregates

`reserveUsage` and `getSharedCommentReplyBudgetSnapshot` use day-scoped `json_each(chain_json)` expansion and correlated lookups. These queries have no explicit candidate cap or overflow sentinel. The three-entry maximum chain depth limits expansion per row, not the number of rows. A daily row-count ceiling must be enforced before these aggregates execute or the aggregates must be rewritten to use a separately bounded candidate ledger.

## Pre-execution guard requirement

The guard must sit at the actual D1 boundary, not only in Workflow `beforeStep`. It must cover every D1 call path, including repository-local direct `db.prepare` calls, `batch`, `exec`, sessions, and all service-specific repositories. Each operation needs a stable audited identity, validated parameter bounds, proven index/candidate bound, and finite read/write budget. Unknown SQL must throw before the underlying D1 method is invoked. Fake-D1 regression tests must assert the raw method call count remains zero for denied statements.

## Account-wide completeness

The governor's account-wide snapshot must carry a provider-backed completeness watermark covering the query window. A poller timestamp or assumed few-minute ingestion delay is not a completeness guarantee. Until the upstream API exposes an authoritative watermark or a separately validated reconciliation method establishes completeness, account-wide headroom remains unproven and deployment must remain blocked.

## Schedule

The natural Worker schedule was changed to :10/:40 in source and configuration in the same candidate. Full-repository stale-reference search and exact-head test evidence remain required.
