# Account-wide D1 usage reconciliation: public API capability review

**Recorded:** 2026-12-29T22:59:10Z UTC  
**Scope:** Public Cloudflare documentation only. No account login, API token, Cloudflare API request, D1/KV operation or production action.

## Finding

Cloudflare documents a beta account endpoint:

`GET /accounts/{account_id}/d1/insights/databases`

It returns usage grouped by database for a requested time window, including `database_id`, `database_name`, query count, `rows_read` and `rows_written`. Cloudflare states that these totals come from the same data as D1 billing and the GraphQL Analytics API, and include every batch in the window: queries, imports and exports, successful and failed. Databases with usage are returned; databases with no usage in the window are omitted. Usage becomes available a few minutes after a batch completes.

The endpoint supports an inclusive `since` and exclusive `until` RFC 3339 window, up to 31 days per request (and up to 90 days old), with a maximum result limit of 1,000 and no pagination. This is sufficient for the account's known two databases, subject to validating the response's resolved `query_window` and complete result.

## Important distinction

Cloudflare's per-statement D1 Insights query endpoint is based on sampled query data and can be lower than billing totals; it excludes imports/exports. Do not use sampled top-query totals as the daily budget authority.

The GraphQL `d1AnalyticsAdaptiveGroups` dataset exposes row and query metrics and retains 31 days, but its documentation says it records a data point only when a request successfully reaches SQL execution. For account-wide billable totals including failed batches, prefer the D1 Insights databases endpoint because its documentation explicitly says it uses the same totals as billing and includes successful and failed batches.

## Candidate Phase 2 role

- Use the account-wide databases endpoint as the authoritative completed-window reconciliation source, summing `rows_read` and `rows_written` across every returned database. Do not filter to the Worker-bound database.
- Store the returned `query_window.from` and `query_window.to` as the exact requested aggregation interval. These fields confirm the requested bounds only; Cloudflare does not publish a separate ingestion-complete watermark or maximum reporting delay.
- Retain the Worker-bound per-step meter for immediate local accounting and diagnosis, but reconcile it against the account-wide database total without double-counting the same time window.
- Treat the few-minute reporting delay as an unconfirmed tail. Because the second database is not measured by the Worker meter, its usage in that tail is unknown. Do not invent a reserve or assume zero. The governor must either establish an evidence-backed upper bound for the tail or fail closed for additional D1 work while the account-wide watermark is stale.
- A separate periodic reconciler could refresh the account snapshot without adding a D1 query to each heartbeat. Its cadence, storage path, Cloudflare API permission, rate limits, and stale-tail policy remain design decisions. This document does not authorise live API calls or any Cloudflare resource use.
- Do not implement the poller, add a token, add a Worker binding, write a D1 ledger, or change production until the user separately authorises the required live Cloudflare access and the complete no-double-counting/interruption design is reviewed.

## Repository D1 binding inventory (static configuration audit, 2026-12-29T23:14Z)

The current Wrangler configurations in this repository declare two distinct D1 database IDs:

| Configuration | Binding / database | Database ID | Role evidenced by config |
|---|---|---|---|
| `wrangler.production-live.jsonc` | `DB` / `rusty-balls-v1-live` | `7d3e71bd-77c5-4840-9e72-f38686a900b6` | Live Worker database |
| `wrangler.production-stage.jsonc` | `DB` / `rusty-balls-v1-live` | `7d3e71bd-77c5-4840-9e72-f38686a900b6` | Staging config points at the same live DB ID; it is not a third database |
| `wrangler.isolated-runtime.jsonc` | `DB` / `rusty-isolated-clean-test-20261210` | `beef045c-1d5a-416d-b76b-0468a1065167` | Isolated test Worker database |

The safe default, isolated-test harness and offline research-Workflow configs declare no D1 binding. This static repository inventory agrees with the two known database IDs used in the Phase 2 design and avoids double-counting the stage config as a separate database. It does **not** prove that no other D1 database exists in the Cloudflare account; only the account-wide usage endpoint can return the complete set that had activity in a confirmed query window. Both known database IDs must be included when reconciling usage.

## Open questions before Phase 2 implementation

1. What refresh cadence is acceptable while keeping the unknown tail safely bounded?
2. Where should the last successful account-wide snapshot and its requested query interval be stored without misrepresenting it as an ingestion-complete watermark or creating an unsafe second source of truth?
3. How will the governor reconcile account totals that include failed queries, imports and exports with Worker step-level metadata that may be missing or incomplete?
4. What is the fail-closed behaviour when the endpoint is delayed, unavailable, incomplete, or returns an unexpected database set?
5. How will an interrupted heartbeat reservation remain charged until account-wide usage confirms settlement?

## References

- Cloudflare API: List D1 Databases by Usage (beta): https://developers.cloudflare.com/api/d1/insights/methods/databases/
- Cloudflare D1 Metrics and analytics (last updated 2026-12-08): https://developers.cloudflare.com/d1/observability/metrics-analytics/
- Cloudflare D1 Find slow and expensive queries: https://developers.cloudflare.com/d1/observability/find-expensive-queries/

## Decision

This is a promising account-wide reconciliation source, not yet an implemented governor. It resolves the earlier assumption that only the Worker-bound database can be measured, but the few-minute reporting delay and unmeasured tail still need a safe policy. No source, migration, release or production change is proposed by this evidence.

## Repository source inventory checkpoint — 2026-12-29T23:15:00Z

The current repository configuration has only one live/staging D1 binding: rusty-balls-v1-live. The second required database appears only in wrangler.isolated-runtime.jsonc, which Source CI uses for a local dry-run; the isolated-runtime deployment workflow is disabled. This narrows the known repository-controlled consumers but cannot rule out other account scripts or consumers outside this repository. Account-wide D1 Insights must continue to sum all databases.

The full 5,000,000-read / 100,000-write limits belong to Rusty. The existing release policy's 3,750,000-read / 75,000-write working ceilings preserve 1,250,000 reads / 25,000 writes as Rusty's own operational headroom. The 2026-12-27 release record documents a real working-ceiling breach at 3,765,789 reads. This is an existing evidence-backed safety policy, not a hypothetical non-Rusty share. No live account query was made.

## 2026-12-29T23:35:00Z UTC — live-feed integration and completeness clarification

The repository integration audit confirms that `scripts/verify-rusty-d1-free-reserve.mjs` is a pure evaluator over supplied JSON snapshots. It does not fetch D1 Insights. The normal Cloudflare release verifier fetches Worker/AI/Workflow analytics but does not call the D1 database-usage endpoint. No routine heartbeat or release workflow currently supplies a live account-wide D1 usage response to the evaluator.

The response's `query_window` records the requested aggregation bounds, not a proof that all usage through `to` has been ingested. Cloudflare documents only “a few minutes” of reporting delay, without a maximum. Do not use `query_window.to` as a complete-through watermark. Phase 2 remains fail-closed until the account-consumer and delayed-tail policy is proven. See `docs/evidence/2026-12-29-d1-insights-reconciliation-tail-review.md`.
