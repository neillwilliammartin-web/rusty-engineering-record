# D1 query-cost observability audit

**Recorded:** 2026-12-31T10:17:31Z UTC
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

## Implementation plan

1. Extend the in-memory D1 usage meter to retain per-query reserved and actual row counts, calls, unknown metadata and over-bound counts.
2. Tag each per-step record with only the sanitized Workflow phase and work-unit kind; never retain heartbeat IDs, job IDs, SQL, bindings or public content.
3. Carry the small bounded summary through durable step envelopes and aggregate it on replay without changing the existing aggregate counters.
4. Include the bounded summary in the existing PostHog event, retaining one request per heartbeat and no extra D1 work.
5. Add deterministic tests for reservation-before-prepare, actual-vs-bound accounting, batch sums, durable replay aggregation, truncation/legacy coverage and PostHog content filtering.

## Guardrails

- Keep the 128 fixed plus 12 generated cost bounds unchanged unless a reviewed query-plan proof requires a higher bound.
- Do not lower any cost bound from observed actuals.
- Keep the 25% Free-plan reserve, 75% working ceilings, per-query, per-step, per-heartbeat and daily reservations unchanged.
- No production D1/KV writes, migrations, manual/synthetic heartbeats, Workflow dispatches, Worker restarts/pauses, public action replays or changes to Gemma 4 26B.
- £0 budget; Cloudflare Free only; Barry Onions untouched.

This is an investigation/design checkpoint only. No implementation or tests are claimed in this entry.
