# D1 account-wide Insights reconciliation and reporting-tail review

**Recorded:** 2026-12-29T23:20:00Z UTC  
**Status:** public-documentation review only; no account/API/Cloudflare access  
**Purpose:** determine whether Cloudflare's account-wide D1 usage analytics can safely seed or continuously reconcile Phase 2 daily pacing.

## Publicly documented facts

Cloudflare's current D1 metrics documentation (last updated 2026-12-08) distinguishes per-database query metadata from account analytics:

1. D1 binding responses include per-query `meta.rows_read` and `meta.rows_written`. These are precise per-query scanned/written row counts. This supports the Phase 1 Worker-bound meter.
2. The account-wide D1 Insights databases endpoint is `GET /accounts/{account_id}/d1/insights/databases`. Cloudflare says its totals are computed from the same data as D1 billing and the GraphQL Analytics API. They include every batch in the requested window: queries, imports and exports, successful and failed. Databases with no usage in the window are omitted.
3. Cloudflare says usage is available “a few minutes” after a batch completes. The public documentation does not state a maximum reporting delay or a hard freshness SLA.
4. The separate top-query Insights endpoint is based on sampled per-statement data. Cloudflare explicitly warns its totals can be lower than the account database endpoint, billing and GraphQL Analytics totals, and it excludes imports/exports. It is useful for diagnosis, not as the governor's authoritative account-wide debit.
5. D1 analytics history is retained for 31 days. The database usage endpoint supports bounded time windows and returns per-database totals.

Sources:
- https://developers.cloudflare.com/d1/observability/metrics-analytics/
- https://developers.cloudflare.com/api/d1/insights/methods/databases/
- https://developers.cloudflare.com/api/d1/insights/methods/queries/
- https://developers.cloudflare.com/d1/observability/billing/
- https://developers.cloudflare.com/d1/observability/find-expensive-queries/

## What this means for Rusty

- The account-wide database endpoint is the correct public source for reconciling all D1 databases and all billed operations. It must not be replaced by summing sampled top-query Insights rows.
- The endpoint is not a real-time reservation ledger. A delay of “a few minutes” with no documented maximum means a governor cannot know the current account-wide total during that tail from Insights alone.
- The Worker-bound meter provides immediate per-query measurements for the primary database, but it cannot see activity from another database or another account consumer.
- Repository config review finds the second known database only in the isolated-runtime config; this does not establish that no other account consumer can access it. The account-wide endpoint must remain authoritative for reconciliation.
- Imports/exports and failed batches count in account-wide totals but are not fully represented by the Worker binding meter. Any account activity not proven to pass through the instrumented runtime remains part of the unobserved tail.
- The sampled top-query endpoint may identify likely expensive statements, but cannot close the account-wide accounting gap.

## Tail bound assessment

A safe live governor needs a conservative upper bound for all usage that may have occurred but is not yet visible in the authoritative account-wide Insights totals.

No such finite bound is established by current repository evidence:
- the account may have other consumers beyond the two database IDs known to this repository;
- the second database is not currently bound to the metered production Worker;
- imports/exports and other database consumers are included in account billing totals but are outside this Worker meter;
- Cloudflare publishes a typical availability delay (“a few minutes”), not a maximum delay;
- no source-backed per-minute maximum is established for all possible account consumers during that delay.

Therefore a fixed “three-minute” or “five-minute” reserve would be invented, not evidence-backed. Do not choose one. Do not treat an absent database from the response as zero usage without checking the requested time window and complete account result semantics.

## Safe reconciliation options

### Option 1 — prove every account consumer is metered

Complete an account consumer inventory from authorised source/config evidence and prove that every D1 operation, including any second-database use, imports and exports, is either instrumented or disabled. Repository evidence alone does not currently prove this account-wide closure. This option is not yet available.

### Option 2 — bounded blind-tail reserve

This is viable only after establishing a defensible maximum account-wide rows-read and rows-written rate for every unobserved consumer across the maximum analytics delay, including concurrency and imports/exports. No such maximum or delay SLA is currently documented. Do not implement a guessed reserve.

### Option 3 — fail closed

Until Options 1 or 2 are proven, account-wide available capacity is **unknown**. The governor must not grant a new account-wide safe allowance based only on the primary Worker meter or delayed Insights totals. Existing Phase 1 metering remains useful for diagnostics and per-Worker attribution but does not solve account-wide allocation.

## Operational use of Insights

- A separately authorised operator/account-audit action may fetch the account-wide database endpoint to reconcile historical time windows and identify which databases used capacity. That is not authorised by this review and must not be run now.
- Do not add a new per-heartbeat request, PostHog event, scheduled API poll, or synthetic heartbeat to obtain these totals.
- If an already-existing authorised process later supplies the account-wide response, record its exact UTC query window, retrieval time, all returned database IDs, and any incomplete/failure state. Treat the window as requested bounds, not proof that the latest few minutes are fully ingested.
- For a post-day reconciliation, query a fully closed UTC window only after allowing a separately documented reporting delay; because no maximum delay is published, completeness must be verified rather than inferred from waiting an arbitrary number of minutes.

## Decision

**Phase 2 remains blocked in fail-closed design mode.** The correct authoritative reconciliation source is identified, but its reporting tail has no documented maximum and the complete set of account consumers is not proven. No governor implementation, D1 migration, Cloudflare call, Worker/Workflow operation, deployment or public Moltbook action is justified.

This is a design/evidence conclusion, not a claim that Rusty has used any particular amount of D1 today.


## Repository integration check — 2026-12-29T23:23:00Z UTC

A read-only repository check distinguishes the public API capability from what the current release code actually does:

- `scripts/verify-rusty-d1-free-reserve.mjs` contains a pure `evaluateD1FreeReserve({ databaseList, usage, since, until })` function and a CLI that reads two supplied JSON files. It validates the response window, counts all returned database rows, requires both known Rusty database IDs in the separate database inventory, and fails closed when values or result completeness are missing. It does **not** fetch Cloudflare data itself.
- `scripts/verify-rusty-cloudflare-free-reserve.mjs` invokes the Cloudflare reserve checker for Workers/AI/Workflow analytics. The inspected D1-free-reserve implementation's network path calls the GraphQL analytics endpoint for those non-D1 metrics; it does not call `/d1/insights/databases`.
- Workflow inventory shows the D1 evaluator is explicitly excluded from the live deployment asset bundle and is referenced by the offline CPU-profile workflow only. No current scheduled heartbeat or normal release workflow was found to fetch the D1 database-usage endpoint and pass its result into the evaluator.
- Therefore the evaluator is a useful offline acceptance component, not an existing live account-wide D1 watermark feed. It must not be described as already supplying current usage to the governor.

This narrows the Phase 2 integration question: the account-wide endpoint and a strict evaluator exist as separate pieces, but no authorised live data path connects them. Do not wire a new poller or call the endpoint as part of this continuation. A separate approved design would need to choose a safe operational refresh process, account analytics permission, exact time-window/watermark persistence, and fail-closed treatment of the delayed tail without introducing a per-heartbeat request.


## 2026-12-29T23:25:00Z UTC — clarify query-window versus ingestion watermark

The response's `result_info.query_window` echoes the aggregation interval that was requested. Cloudflare's public schema does not expose a separate “complete through” timestamp, ingestion watermark, or maximum delay. Matching `query_window.to` to wall-clock time therefore cannot prove the recent tail is present. The offline evaluator's exact-window check proves only that the supplied snapshot covers the requested boundaries, not that the values are final. Phase 2 must not treat `query_window.to` as a complete-through watermark.
