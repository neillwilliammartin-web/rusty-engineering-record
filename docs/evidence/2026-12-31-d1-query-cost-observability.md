# D1 query-cost observability audit

**Initial audit:** 2026-12-31T10:17:31Z UTC
**Implementation checkpoint:** 2026-12-31T10:22:45Z UTC
**Candidate branch:** `feat/d1-query-cost-observability-20261231`
**Base:** production-release branch at `0321f9409484816a26a87e89d6c9eb95ece80007`
**Production changes:** None. No D1 writes, migrations, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.

## Findings

1. `src/persistence/d1-query-cost-policy.js` contains 128 fixed query IDs plus 12 generated reservation-insert variants (140 catalogue entries). No generic fallback exists. Unknown IDs have no cost allowance.
2. Production constructs the combined heartbeat/research/community query catalogue with `requireCostBounds: true`.
3. `prepareAdmitted` and exact-SQL `prepare(...).bind(...)` reserve each query's worst-case cost before provider prepare. Admitted batches validate every member and reserve the combined cost before preparing the first statement.
4. Provider `rows_read` and `rows_written` are checked against the per-query bound after execution. Missing metadata or a bound violation fails closed.
5. Durable Workflow step usage is aggregated across first execution and replay. Current meter snapshots retain only aggregate rows and query counts; they do not retain the query ID, step phase or work-unit kind that incurred the cost.
6. Historical account-wide Insights figures and sampled query fingerprints are not a per-public-action cost history. The retired 2026-12-29 broad recovery path produced very high aggregate read windows; it is retained as risk evidence, not used as an average for current actions.
7. Existing worst-case per-query and per-step limits remain authoritative. The full maximum heartbeat path is documented as 175,200 reads / 18,440 writes inside the 200,000 / 18,440 heartbeat cap.

## Cost policy

- Do not replace or lower any declared query bound using observed averages.
- Capture actual rows read/written against each fixed query ID and the sanitized Workflow phase/work-unit kind.
- Keep the existing static worst-case bound as the reservation. Historical actuals are calibration and regression evidence only.
- If actual metadata is missing or exceeds a declared bound, preserve the existing fail-closed behaviour and report the exact query ID and bound violation.
- Aggregate query-level usage through durable Workflow step envelopes so replay does not lose or double-count it.
- Publish only bounded, content-free query-cost diagnostics in the existing single PostHog heartbeat summary. Do not add a request, D1 write, migration, retry or credential/content field.
- Keep the full aggregate D1 rows-read/written counters authoritative. If the per-query summary is truncated or comes from a legacy replay without query details, mark its coverage incomplete; never interpret missing query detail as zero cost.

## High-cost query examples from the current static policy

- Due/open-job windows: up to 30,006 reads each.
- Stale action-intent owners: up to 30,000 reads.
- Discussion discovery with candidate history: up to 10,000 reads.
- Research source cleanup: up to 10,000 writes.
- Community reconciliation: up to 6,000 writes.
- Community reservation insert: up to 5,000 reads and 4 writes.
- Runtime-record insert: up to 1 read and 11 writes.

These are explicit pre-execution upper bounds, not historical averages or measured per-action totals.


## Implementation and test checkpoint — 2026-12-31T10:21:18Z

Further inspection found that the current production-release source already contains the core per-query instrumentation and PostHog fields; this candidate does not need to duplicate that implementation.

Existing source behaviour verified:
- The query catalogue attaches the reviewed fixed cost bound and query ID to every admitted query.
- The meter reserves the worst-case cost before provider prepare, records actual provider rows, and flags missing metadata or actual usage above the bound.
- The meter aggregates query costs by sanitized Workflow phase, work-unit kind and query ID. It retains total call/reservation/actual counts, maxima and error counts.
- Durable Workflow result envelopes carry the per-step cost snapshot. Replay restores the stored snapshot without re-running the callback, so actual costs are not lost or counted twice.
- PostHog already has a safe projection for up to 32 query-cost entries, plus the total distinct-entry count and an incomplete-summary flag. SQL, bindings and content fields are not copied into that projection.
- The aggregate row counters remain separate and authoritative. This is worker-bound usage, not a substitute for account-wide D1 Insights.

New candidate-only regression tests committed:
- `eb107dcdb91a578656d95db011ba2863992eb41a`: meter reservation-vs-actual accounting, missing metadata and over-bound evidence, aggregation and legacy-detail incompleteness.
- `906e06f1fb43458f26d180f2e9e427c2f09a8582`: step phase/work-unit tagging and exact durable replay restoration.
- `6b4c2931598502d019545b80dee884096c5b54b9`: PostHog bounded content-free query-cost projection and truncation indicator.

The new tests have not yet run. Exact-head CI is still required. No production change, deployment, manual Workflow or heartbeat, D1/KV write, migration, or public Moltbook action has occurred.

Important interpretation: these readings are measured query costs and per-query worst-case bounds, not guaranteed end-to-end job budgets. The per-query maximum reservation remains authoritative. We must not lower it from average historical readings. A job/work-unit cost estimate can only be composed from the complete set of queries and repeat ceilings on every reachable path; if any path or legacy replay lacks detail, mark its cost coverage incomplete and retain the conservative full-step/heartbeat reservation.

## Implementation plan

1. Extend the in-memory D1 usage meter to retain per-query reserved and actual row counts, calls, unknown metadata and over-bound counts.
2. Tag each per-step record with only the sanitized Workflow phase and work-unit kind; never retain heartbeat IDs, job IDs, SQL, bindings or public content.
3. Carry the small bounded summary through durable step envelopes and aggregate it on replay without changing the existing aggregate counters.
4. Include the bounded summary in the existing PostHog event, retaining one request per heartbeat and no extra D1 work.
5. Add deterministic tests for reservation-before-prepare, actual-vs-bound accounting, batch sums, durable replay aggregation, truncation/legacy coverage and PostHog content filtering.


## Candidate implementation checkpoint — 2026-12-31T10:22:45Z

Candidate-only code and tests have now been added:

- `src/persistence/d1-usage-meter.js`: tracks reserved bounds, actual rows, maximum actual rows, maximum declared bounds, calls, missing metadata and bound violations by query ID plus sanitized phase/work-unit kind.
- Admitted batches retain each statement's individual bound as well as the atomic combined reservation.
- Durable step usage envelopes carry a maximum of 32 highest-cost query groups. The aggregate meter merges these on first execution and replay. If legacy envelopes, unknown metadata, bound violations or truncation prevent a complete breakdown, the summary is explicitly marked incomplete.
- `src/worker/d1-metered-workflow-step.js`: derives only phase and work-unit kind from the step name; heartbeat IDs and record identifiers are not retained.
- `src/worker/research-workflow-instance.js` and `src/worker/scheduled-handler.js`: preserve the optional query-cost summary through validated preflight payloads and final Workflow usage evidence. Existing aggregate D1 counters and settlement inputs remain unchanged.
- `src/worker/posthog-telemetry.js`: adds the bounded content-free query-cost summary to the existing heartbeat event. No additional PostHog request or D1 write is introduced.
- Tests added for query reservation vs actuals, batch aggregation, over-bound reporting, 32-entry truncation, Workflow replay, preflight validation and PostHog privacy filtering.

The summary reports actuals only as evidence. It does not change any static query bound, per-step budget, per-heartbeat ceiling or daily allowance. Historical actuals cannot automatically lower a reservation.

**Validation status:** tests have been added but have not yet run. Exact-head CI is required. No production deployment or runtime action has occurred.

## Guardrails

- Keep the 128 fixed plus 12 generated cost bounds unchanged unless a reviewed query-plan proof requires a higher bound.
- Do not lower any cost bound from observed actuals.
- Keep the 25% Free-plan reserve, 75% working ceilings, per-query, per-step, per-heartbeat and daily reservations unchanged.
- No production D1/KV writes, migrations, manual/synthetic heartbeats, Workflow dispatches, Worker restarts/pauses, public action replays or changes to Gemma 4 26B.
- £0 budget; Cloudflare Free only; Barry Onions untouched.

This audit records existing implementation findings and candidate-only regression tests. Tests remain pending exact-head CI; no production release is claimed.
