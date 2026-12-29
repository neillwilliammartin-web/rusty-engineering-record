# Rusty D1 daily pacing — design

**Recorded:** 2026-12-29T20:52:32.040Z UTC  
**Source base:** `a0251e4b5fd3f81ce61e9dc6f7b58449afa17258` on `rusty-production-release-20261211`  
**Owner outcome:** Every natural heartbeat should complete all eligible work successfully with no avoidable holds, while Cloudflare Free resources are paced across 00:00–24:00 UTC. Genuine safety and external failure states remain truthful.

## Intent

Prevent another account-wide D1 daily row-read exhaustion by measuring actual D1 work, identifying wasteful query paths, and making the scheduler use the remaining daily capacity deliberately rather than discovering the hard provider ceiling mid-heartbeat.

## What the source currently does

- The production Worker has one D1 binding, `DB`, to `rusty-balls-v1-live` (database ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`).
- The release reserve verifier sums usage across the account's databases and requires two known database IDs, including `beef045c-1d5a-416d-b76b-0468a1065167`. The Worker cannot directly observe the second database through its current binding.
- The three repository adapters use `.first()`, `.all()` and `.run()` in local wrappers. `.first()` currently discards D1 metadata; `.all()` returns only result rows from the wrapper; `.run()` returns the provider result but is not aggregated.
- The runtime has explicit fail-closed handling for Cloudflare's exact daily read/write exhaustion message, but no measured daily D1 rows-read/rows-written ledger or adaptive pacing controller.
- Workflow callbacks create a fresh runtime inside durable `step.do` callbacks. Any accounting design must survive durable step replay and must not lose already-completed steps' usage when a Workflow instance resumes.

## Approaches considered

1. **Meter at the D1 adapter boundary and carry usage in durable step results (chosen).** Wrap all D1 statements so `first`, `all`, and `run` expose actual metadata to one shared meter. Wrap durable step callbacks so their result stores a compact, validated usage summary; on replay, the saved summary is counted again without re-running D1. This provides per-step and per-heartbeat measurements without adding a telemetry request or an extra D1 query per statement. Add tests that emulate Cloudflare metadata and verify accounting across cached step replay.
2. **Fixed per-heartbeat D1 caps only.** Cheap to implement, but it cannot show which queries are expensive, cannot distinguish a cheap step from a scan-heavy one, and can strand capacity or still exceed the daily limit when workload varies. Rejected as the primary solution.
3. **Poll Cloudflare D1 Analytics from production or add extra telemetry calls.** Could provide account-wide totals but consumes additional Cloudflare requests and violates the current rule that engineering/diagnostics/reporting must not spend Rusty's live-work allowances. Rejected.

## Chosen design

### Phase 1 — exact local metering

- Add a small D1 metering adapter with a per-step counter for rows read, rows written, statement count, and unknown/missing metadata. The meter supports validated snapshot aggregation for durable Workflow replay.
- Implement `.first()` using the metadata-bearing `.all()` operation inside the adapter, returning only the first row to existing callers. Preserve binding semantics and errors.
- Ensure `.all()` and `.run()` add only valid, non-negative safe-integer metadata. Missing or malformed metadata is marked unknown, never silently counted as zero.
- Include the same meter in every D1 repository used by the production runtime. Meter the Cron operation-mode preflight read too, then pass its snapshot through the existing Workflow launch payload. Ensure offline D1 fixtures return realistic `meta.rows_read` and `meta.rows_written` values.
- Wrap durable Workflow step callbacks so each completed step result carries a small versioned D1 usage summary. Use a per-step meter plus a separate heartbeat aggregate meter. The wrapper must preserve the callback's original return value to all callers. Replayed steps must reuse and aggregate the stored summary, not count it twice and not execute the D1 callback again.
- Include the heartbeat aggregate in the existing content-free PostHog heartbeat summary event, rather than writing a ledger row after every SQL statement or adding another request. Include partial usage on failures and mark legacy step results without metering envelopes unknown; never infer a zero-cost heartbeat from missing data.
- Keep payloads content-free: only counters, scope label, status and schema version. No SQL text, bound values, post/comment text, credentials or user data. PostHog fields are explicitly scoped to the Worker-bound database and are not presented as account-wide totals.

### Phase 2 — safe daily pacing

- Use measured completed-step totals and durable reservations to calculate the remaining D1 budget against the remaining UTC day and remaining scheduled work slots.
- Prevent concurrent Profile A/Profile B work from each reserving the same remaining capacity. Reservation must be atomic/idempotent, keyed to UTC day and heartbeat/step identity, and recover safely after interrupted steps.
- Reconcile estimates with actual `meta.rows_read` / `meta.rows_written`. Unknown or incomplete usage is charged conservatively; do not release it just because a step result is unavailable.
- Keep the account-wide D1 Free hard ceilings at 5,000,000 rows read and 100,000 rows written. Do not upgrade, overrun, or use a paid fallback.
- **Account-wide ownership and measurement:** the user has explicitly confirmed that all Cloudflare account resources and allowances are for Rusty. Do not reserve capacity for another user, project or hypothetical consumer. The Worker currently binds only the live Rusty database, while the account-wide release verifier checks two account databases; therefore the runtime meter directly measures only one database. The governor's budget is Rusty's full account-wide Free allowance (5m reads / 100k writes), but its usage accounting must include every database in the account. Do not treat the second database's usage as zero merely because Rusty is the only user. Use existing authorised GitHub evidence and offline design work to establish how both databases can be accounted for without extra per-heartbeat Cloudflare calls. Keep the existing account-wide release verifier authoritative. If account-wide usage cannot be reconciled, fail closed rather than invent a second-user reserve or silently ignore usage.
- Do not reserve an arbitrary emergency pool or hypothetical non-Rusty share. Pace Rusty's full account-wide allocation across all 48 natural slots, while retaining operational headroom only if evidence shows it is required by provider semantics or existing safety policy.
- Optimise query scans only where source/SQLite `EXPLAIN QUERY PLAN` and representative offline fixtures prove the query reads less without changing results or public-action safety.

## Non-goals and safety constraints

- No Cloudflare calls or D1/KV reads/writes/migrations for engineering, diagnostics, tests, profiling or deployment preparation.
- No production D1 test, synthetic/manual heartbeat, manual Workflow trigger, public Moltbook action, challenge replay, Worker restart/pause, or automatic rollback.
- No increase to provider quotas, paid plan, paid fallback, model switch, secret change, Cron change, public-action limit change, or loosening of public readback/duplicate safeguards.
- Keep Gemma 4 26B as Rusty's default AI brain, £0 budget, Cloudflare Free only, public-only Moltbook behaviour, and all existing 50/day public comment/reply and three-per-heartbeat limits.
- Release only through the established controlled workflow after exact-SHA tests, reproducible build, offline proof, strict CPU and all existing safety gates pass. A failed gate means repair forward, not rollback.

## Acceptance

1. Every D1 statement executed by Rusty's Worker runtime is metered or explicitly marked unknown; no silent zero defaults.
2. `.first()` callers retain the same row/null contract and error behaviour.
3. Metered results match simulated Cloudflare metadata for reads and writes.
4. Durable step replay aggregates saved usage once, without re-executing D1 or double-counting.
5. Concurrency, interruption, UTC reset, duplicate step identity and incomplete metadata are covered by offline tests.
6. No extra Cloudflare request, no extra D1 query per SQL statement, no public action, and no change to production bindings or migration state is introduced by Phase 1.
7. Phase 2 does not consume capacity beyond its configured account-wide allocation; unknown external database usage cannot be treated as zero.
8. Existing full test suite and controlled release gates pass on the exact candidate SHA before any deployment.

## Decision

Proceed with Phase 1 metering and query-cost evidence first. Do not implement a full daily governor until the meter and the account-wide allocation boundary are proven. This is the shortest safe route to a controller that can genuinely protect the full day rather than merely moving the failure later.

## Phase 1 implementation checkpoint — 2026-12-29T21:21:24Z

- Candidate PR #1587, branch `fix/rusty-d1-daily-pacing-20261229`; exact code head at this checkpoint `342c8b0c401acf0fa691cdae645ba9cc9bfd1629`.
- D1 usage metering is wired across the heartbeat, research and community-action-budget repositories, the Cron preflight and durable Workflow steps/replays.
- The existing content-free PostHog heartbeat event carries the numeric snapshot without an additional request.
- Exact-head Source CI: 2,602 tests passed, zero failed; fast PR feedback, offline verification regression checks, offline CPU profile and first-pass writing regression passed.
- No production Worker changes, D1/KV operations, migrations, synthetic heartbeats, manual Workflow triggers or public Moltbook actions were performed.
- Phase 1 instrumentation is implemented. Offline query-plan/scan-bound evidence remains Task 4. Phase 2 daily pacing governor is deliberately not included in this PR. The meter only measures the Worker-bound database; the second account D1 database remains unmeasured, so no account-wide allocation claim is made.


## Phase 2 allocation boundary review — 2026-12-29T22:32:00Z

- Re-read the current account-wide reserve verifier and the historical account audit. The verifier totals usage across all returned databases and checks both required database IDs, while the Worker runtime binds and meters only `rusty-balls-v1-live`.
- The 2026-12-08 historical account audit recorded 2,611 account-wide rows read and 868 rows written, of which the Rusty-bound database accounted for 2,470 reads and 821 writes. The other account databases therefore accounted for 141 reads and 47 writes during that observed partial-day window. This is historical evidence only, not a current-day allocation or a safe upper bound.
- The second required database cannot be assumed idle, and no current account-wide usage was fetched because live Cloudflare calls are prohibited for engineering/diagnostics. Therefore a fixed runtime allocation cannot safely treat the Worker-bound meter as account-wide usage.
- Phase 2 remains blocked on a documented account-wide allocation boundary: either establish an evidence-backed maximum for non-Rusty databases from already-authorised existing records, or design a safe externally reconciled reservation model that does not add Cloudflare calls to each heartbeat and fails closed when account-wide usage is unknown. Do not allocate the full 3.75m reads / 75k writes working threshold to Rusty on the basis of the Worker meter alone.
- No source, migration, release configuration or production state changed as a result of this review. No Cloudflare call, D1/KV operation, Worker deployment or public Moltbook action occurred.


## Owner clarification — 2026-12-29T22:39:19.597Z UTC

- The user explicitly confirmed that all Cloudflare account resources and allowances are for Rusty. There is no other user or project for which capacity should be reserved.
- Phase 2 must therefore treat the full account-wide Free ceiling (5,000,000 rows read and 100,000 rows written per UTC day) as Rusty's allocation. Do not invent or preserve a hypothetical non-Rusty allocation.
- This does not make the second database irrelevant: its actual usage still counts against the same account-wide ceiling and must be included in the governor's account-wide accounting. The Worker-bound meter alone cannot observe it.
- Next design question: determine an evidence-backed, no-extra-heartbeat-request method to reconcile both databases' usage, or define a conservative fail-closed accounting state when the account-wide total is unknown. No live Cloudflare usage call is authorised by this clarification.
- No source logic, migration or production state changed.


## Account-wide analytics reconciliation option — 2026-12-29T22:59:10Z UTC

Public Cloudflare documentation now identifies a candidate authoritative source for completed account-wide D1 usage: the beta `GET /accounts/{account_id}/d1/insights/databases` endpoint. It returns per-database rows read/written over a caller-specified UTC window and Cloudflare says the totals match billing/GraphQL analytics and include all batches, including imports, exports, and failed batches. Usage is available a few minutes after completion. The endpoint supports at most 31 days per window and 1,000 returned databases; the account's known two databases fit this limit.

Use this endpoint as a possible periodic reconciliation source, not the sampled per-statement Insights endpoint. The latter can undercount billing totals. Preserve the exact returned `query_window` as a confirmed watermark. The Worker-bound meter can cover immediate local usage, but the second database remains unknown during the analytics delay. Phase 2 must not treat that tail as zero or invent a reserve: it needs an evidence-backed tail bound or a fail-closed policy while the account-wide watermark is stale.

A separate periodic reconciler may avoid adding a D1 query to every heartbeat, but its cadence, storage, permissions, rate limits, no-double-counting method and interrupted-reservation handling remain open. This is public documentation research only. No account API call, token use, Cloudflare/D1/KV operation, poller, source change or production change is authorised or performed. Full evidence: `docs/evidence/2026-12-29-d1-account-wide-insights-reconciliation-design.md`.
