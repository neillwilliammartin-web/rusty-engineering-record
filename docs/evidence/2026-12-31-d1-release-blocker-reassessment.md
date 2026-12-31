# D1 release-blocker reassessment

**Recorded:** 2026-12-31T01:37:28.474Z UTC  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Candidate source head inspected:** `63fc78d18e56f828eaadb211a6da621a51ae1e12`

## 1. Account-wide reporting completeness

- The reconciler queries account-wide D1 Insights and verifies the exact requested date window, result count, database identifiers and monotonic counters.
- Cloudflare's response used by this repository does not expose a completeness watermark. The five-minute end offset is a reporting-lag allowance, not proof that the provider has finished reporting.
- The reconciler correctly records `status: estimated`, `completenessStatus: estimated`, a null watermark and an explicit reason. It must never label these counters provider-verified.
- The current governor recomputes and validates the estimate from the persisted counters and time window. It uses the greater of a fixed observed baseline and the current-day average over a 30-minute tail horizon, multiplied by two.
- This is a conservative planning estimate, not a mathematical upper bound on unbounded provider delay or unobserved activity. Do not describe account-wide reporting as complete. The only safe release posture without a provider watermark is estimate-only, preserve the 25% reserve, include pending reservations and unknown activity, and close additional D1 work when the estimate reaches the working ceiling or the snapshot is stale/regressed/malformed.
- Do not invent a provider watermark or silently convert the estimated snapshot to verified. A provider completeness guarantee or independently complete account-level usage source is required before the word "complete" can be used.

## 2. Pre-execution per-query limits

- The current query catalogue validates exact SQL templates and binding shapes before calling the provider's `prepare`. Raw/unadmitted statements and unsupported operations are rejected on the metered Worker database wrapper.
- The catalogue currently does **not** carry a uniform, explicit per-query maximum for rows read and rows written. Binding validation plus SQL `LIMIT` clauses and the workflow-step budget are not, by themselves, proof that every individual query has a defensible worst-case cost.
- Some paths are bounded by indexed key lookups or capped ID arrays; others use parameterised limits or CTE windows. Each needs an auditable cost classification and a verified SQL-plan/index basis. Queries that cannot be bounded must fail closed before provider prepare.
- Therefore this blocker remains open. Do not claim every D1 query has an explicit pre-execution cost ceiling yet.

## 3. Durable paging migration

- The candidate's former `0010_research_scan_cursors_and_generations.sql` conflicted with the already-used migration sequence. It has been removed from the Worker candidate's production migration directory; the offline SQLite fixture remains under `tests/fixtures/d1/`.
- Separate PR #1634 carries `0012_research_scan_cursors_and_generations.sql` and a manual-only migration workflow. The workflow verifies the exact commit and SQL hash, stages only migration 0012, and checks the migration ledger, two tables and four generation triggers.
- PR #1634 is open and unmerged. Its workflow has not been dispatched. No production schema change has occurred.
- The schema must be applied before deploying the Worker code that depends on these tables. Production activation still requires a fresh explicit approval, a current account-wide usage/headroom check, confirmation of the exact production migration history, and a timestamped audit record. The migration must not be run merely because its PR is green.

## Exact-head validation observed

At candidate head `63fc78d18e56f828eaadb211a6da621a51ae1e12`:
- Rusty source CI: passed.
- First-pass writing regression: passed.
- Offline verification regression: passed.
- Independent Cron wake watchdog: passed.
- Offline CPU profile: passed (diagnostic only).
- Fast PR feedback was still in progress at the last poll.

These tests do not close the three release blockers above. No live Cloudflare/D1 calls, migration, deployment, Workflow dispatch or public Moltbook action was performed during this review.


## Query-bound evidence refinement — 2026-12-31T01:39:38.416Z UTC

A second pass against candidate source head `63fc78d18e56f828eaadb211a6da621a51ae1e12` confirms that several cost controls are already stronger than a simple result LIMIT:

- **Usage reservations:** an atomic monotonic daily counter refuses the 1,001st reservation; the repository also reads a `LIMIT 1001` day window and refuses on the sentinel. Each stored chain is capped at three entries and the serialized chain prefix is capped at 512 bytes. Daily usage aggregates and shared-comment guards are therefore bounded by at most 1,000 reservation rows and at most 3,000 chain expansions, assuming the existing day-leading index and counter invariant remain intact.
- **Community reservations:** per-bucket admission reads a `dailyLimit + 1` window using the day/bucket/status index and refuses on overflow. The aggregate snapshot SQL uses bounded follow/comment windows (4 and 51). Reconciliation key arrays are capped at 1,000 unique IDs per array; readback arrays are capped at 2,000.
- **Public-action intent history:** exact parent lookup is capped at 1,001 and refuses above 1,000. Job candidate history is checked with a 5,001-row sentinel before open/due-job selection. Stale-action recovery has a 2,001-owner/result ceiling and returns overflow without releasing the lease when exceeded.
- **Research paging:** joined-conversation and Profile B candidate pages have fixed page sizes, fixed upper boundaries and durable cursor checkpoints. These still depend on migration 0012 being applied before the Worker code is activated.

These controls bound the listed query families; they do **not** constitute a universal per-query budget catalogue. Remaining proof must cover every reachable statement's maximum index entries examined, joins, rows changed and parameter expansion. In particular, simple output LIMITs on other job/research listing and stale-recovery paths are not accepted as a scan-cost proof without matching index/plan evidence. The per-query blocker remains open until every statement is classified and admitted against an explicit bound or denied before provider prepare.


## Migration 0012 integrity check

**Recorded:** 2026-12-31T01:41:57.533Z UTC

- PR #1634 is merged to `main` as `4f408f9d0248446e25ec386ffdc1b3215f2ee626`. This is a repository merge only; no production D1 migration was run.
- Independently recomputed SHA-256 over the exact `main` migration file `migrations/0012_research_scan_cursors_and_generations.sql`: `cc8a83628bfa5e26ff83d1f4dc58314dba7ef67045870973a06c3a6fc71c8599`. It matches the workflow's pinned expected digest exactly.
- The workflow stages exactly one SQL file, checks out the pinned Wrangler toolchain, applies migration 0012 only, and verifies the migration ledger entry, two paging tables, four generation triggers and both ordering indexes.
- The workflow remains manual-only. Its approval phrase is an extra technical guard and is not owner approval in chat. No dispatch, token use or live D1 query was performed.

## Remaining query-cost work

- Source review confirms the catalogue currently contains 70 heartbeat entries, 43 research entries, 11 community-budget entries and 4 governor entries. Binding validation and exact SQL admission happen before provider `prepare`, but entries do not yet all carry a uniform reviewed maximum rows-read/rows-written contract.
- Some high-cost day-ledger aggregates are preceded by a 1,001-row sentinel check, and some bounded candidate windows already have explicit maxima. This is useful evidence but is not yet a complete catalogue-wide proof: every admitted statement and batch needs its own bound and evidence for scanned rows, not only returned rows.
- Remaining work: add an explicit per-query cost declaration, tie each declaration to indexed candidate windows or unique-key bounds, enforce it before provider preparation/batch execution, and fail closed for any unclassified query. Queries without a defensible finite bound must use a bounded candidate window plus overflow refusal.
- Account-wide Insights still has no documented completeness watermark or maximum reporting delay. Its data must remain explicitly estimated; no source evidence supports claiming it complete. Preserve the reserve and close new D1 work whenever conservative estimated headroom is insufficient.


## Current Cloudflare documentation cross-check

**Recorded:** 2026-12-31T01:41:57.533Z UTC

Official Cloudflare D1 documentation was rechecked:

- The account-wide `GET /accounts/{account_id}/d1/insights/databases` endpoint totals every batch in the window, including queries, imports, exports, successful and failed batches, and uses the same data as billing and the GraphQL Analytics API. Cloudflare says usage is available “a few minutes” after a batch completes, but publishes no maximum reporting delay or completeness watermark in the response contract: https://developers.cloudflare.com/api/d1/insights/methods/databases/
- The top-query endpoint is explicitly sampled/estimated and excludes imports/exports, so it cannot replace the account-wide database usage endpoint: https://developers.cloudflare.com/api/d1/insights/methods/queries/
- D1's Workers Binding API returns precise per-query rows-read/rows-written metadata after execution. Cloudflare describes rows-read as rows scanned, not merely rows returned: https://developers.cloudflare.com/d1/observability/metrics-analytics/
- The GraphQL analytics dataset records a point only when a request successfully reaches SQL execution. It therefore cannot alone account for calls failing before SQL starts. The billing-aligned database usage endpoint remains the best account-wide reconciliation source, but its documented delay is not a hard completeness guarantee.

Decision unchanged: report measured historical windows as provider totals, current/incomplete windows as estimates with explicit uncertainty, and never call the live account-wide snapshot complete without a published guarantee or an independently proven mechanism. Query cost declarations must bound scanned rows before execution; observed post-execution metadata is validation evidence, not a pre-execution guard.


## 2026-12-31T01:58:34.527Z UTC — superseding completeness and cost-policy clarification

### Account-wide reporting: coverage vs. temporal completeness

The reconciler already calls Cloudflare's account-wide `GET /accounts/{account_id}/d1/insights/databases` endpoint with `limit=1000`, an exact `since`/`until` window and `order_by=rows_read`. It checks `result_info.count`, the exact returned `query_window`, and rejects responses with 1,000 rows because the API does not paginate and truncation cannot be ruled out. Cloudflare documents that this endpoint includes every batch in the window (queries, imports, exports, successes and failures), and includes deleted databases that had usage. This resolves database-coverage/truncation handling for account-wide usage below the 1,000-database cap.

Cloudflare documents that usage is available "a few minutes" after a batch completes, but publishes no maximum delay or completeness watermark. Therefore temporal completeness remains unprovable; the stored snapshot must stay `estimated`. The five-minute end offset is a lag allowance, not a watermark. Source: https://developers.cloudflare.com/api/d1/insights/methods/databases/

### Per-query bounds: implementation now present

The earlier statement that no uniform per-query policy existed is superseded by `docs/evidence/2026-12-31-d1-query-cost-contract.md`. The production catalogues now require explicit read/write bounds for 128 exact IDs plus 12 generated reservation-insert variants. Unknown IDs have no fallback. The metered wrapper reserves worst-case costs before provider prepare and validates returned counters afterward. Exact-head CI remains required; query-plan/index evidence remains part of final verification.

### Paging migration

PR #1634 is merged to `main` as `4f408f9d0248446e25ec386ffdc1b3215f2ee626`. Migration 0012 is not applied to production. Its manual-only workflow has not been dispatched. Fresh explicit approval and current account-wide headroom evidence remain mandatory.

## 2026-12-31T02:02:00.416Z UTC — D1 catalogue guard correction

- Corrected an over-escaped regular-expression check in `src/persistence/d1-usage-meter.js`: the optional `validated-catalogue-read-window` evidence class now recognises the SQL keyword `LIMIT` correctly.
- No current cost-policy entry uses this evidence class, so this did not change current production query admission or any cost ceiling. It prevents a future valid bounded query from being rejected due to the guard's pattern.
- Added `tests/persistence/d1-usage-meter.test.js` coverage for a `LIMIT ?` query being admitted and the same query without `LIMIT` being rejected.
- Exact-head test workflows are the validation gate; no production action was performed.

## 2026-12-31T02:04:45.053Z UTC — heartbeat reservation and step-budget correction

- Review found that dividing remaining daily headroom by all remaining natural slots made the first-slot reservation smaller than the newly reviewed worst-case initialization and finalization tails (for example, 3,750,000 reads / 48 slots is 78,125, below the 160,000-read initialization-plus-tail bound). This could deny a safe heartbeat before work began despite sufficient daily headroom.
- Changed reservation to a single bounded burst, capped by the remaining daily working allowance and the per-heartbeat ceiling. Only one heartbeat reservation may be in flight; settlement replaces it with measured usage before another natural slot is admitted. The 3.75m-read / 75k-write working ceilings and 25% provider reserve remain unchanged.
- Initialization now reserves the work-unit plus finalization and settlement tails. Maximum full-heartbeat sequence is 175,000 reads and 4,258 writes: initialization 150,000/2,000; work unit 15,000/250; finalization 9,900/2,003; settlement 100/5. The whole-heartbeat caps are 200,000 reads / 4,258 writes.
- Added regression coverage for first-slot burst reservation, exact budget arithmetic, and the complete worst-case initialization/work-unit/finalization/settlement sequence. Exact-head CI must pass. No live Cloudflare/D1 action or production operation was performed.

## 2026-12-31T02:09:38.505Z UTC — preflight write allowance included

- A final accounting pass confirmed that the preflight D1 usage meter is carried into the heartbeat aggregate. Its reserved maximum of five writes therefore must be included in the heartbeat cap as well as the initialization, work-unit, finalization and settlement costs.
- Raised the whole-heartbeat write cap and one-in-flight reservation ceiling from 4,258 to 4,263. The full worst-case sequence is now 175,200 reads (including the 200-read preflight allowance) and 4,263 writes (5 preflight + 2,000 initialization + 250 work unit + 2,003 finalization + 5 settlement).
- Updated the full-sequence regression to exercise the preflight maximum. Daily working limits remain 3.75m reads / 75k writes; the 25% provider reserve is unchanged. Exact-head CI remains required.

## 2026-12-31T02:19:01.727Z UTC — D1 index-write amplification correction

- Exact-head source CI exposed two cost-bound violations: a single `heartbeat-runtime-record-insert` reported 8 writes against a bound of 1, and `research-schedule-by-name-update` reported 2 against a bound of 1. Cloudflare's D1 documentation confirms that writes to indexed columns add index writes to `meta.rows_written` (see https://developers.cloudflare.com/d1/reference/faq/).
- Audited all 53 fixed write-policy entries against the current migration indexes and triggers, and raised the dynamic usage-reservation insert family to include its primary and three secondary index writes. Examples include runtime-record inserts (maximum 11), research-record saves (7), community reconciliation (6,000 for 2,000 rows), and discussion-source cleanup (10,000 for 2,000 rows).
- Increased reviewed Workflow write ceilings to initialization 7,000; work unit 800; finalization 10,623; settlement 5; plus preflight allowance 5. The full maximum sequence is 18,433 writes. Read ceilings remain 175,200 including preflight, within the 200,000 heartbeat cap. Whole-heartbeat write cap is 18,433; daily working limits remain 3.75m reads / 75k writes with the 25% provider reserve unchanged.
- Added full-step arithmetic coverage. The exact-head source CI run that found the two violations is a failed validation result, not a production failure. Re-run exact-head CI after this correction; no production D1 queries, migrations, Worker deployment or public actions were performed.

## 2026-12-31T02:21:19.316Z UTC — preflight reservation write ceiling corrected

- The full source suite found that required preflight was still being held: the daily governor persists both today's reservation and its next-day carryover, and each insert now reserves five index-inclusive writes, plus one compare-and-swap state update. The previous five-write preflight allowance could not admit that complete sequence.
- Raised the preflight write allowance to 11 (two five-write state inserts plus one one-write update) and the full-heartbeat write ceiling to 18,439. The maximum sequence is now preflight 11 + initialization 7,000 + work unit 800 + finalization 10,623 + settlement 5 = 18,439. The 200,000 read ceiling and daily 3.75m/75k working limits remain unchanged.
- Updated the dynamic reservation-insert assertion and full-sequence regression. Re-run exact-head CI; no live Cloudflare or production action was taken.


## 2026-12-31T02:25:09.158Z UTC — exact-head validation and D1 gate update

**Current candidate source head:** `60702a5665ff79acd6b9ee5a3d93c6c3d549e1ad`.

### Query cost limits

- The production catalogues now have 128 exact query IDs (74 read declarations and 54 write declarations) plus 12 generated usage-reservation insert variants: 140 actual entries.
- All entries have explicit read/write maxima; there are no generic fallback costs. The metered wrapper reserves the declared maximum before provider prepare and fails closed on missing or exceeded metadata.
- Write bounds account for table, primary/secondary-index and trigger writes. This includes runtime-record insert fan-out, research-record generation writes, bulk event inserts, community reconciliation and discussion-source cleanup.
- The full heartbeat ceilings are 200,000 rows read / 18,439 rows written. Step budgets are preflight 200/11, initialization 150,000/7,000, work unit 15,000/800, finalization 9,900/10,623 and settlement 100/5. Only one natural-heartbeat reservation is in flight; it is replaced with measured usage before the next slot. Daily working limits remain 3.75m reads / 75k writes, preserving the 25% provider reserve.
- The local Wrangler restart tests apply local-only copies of migrations 0010, 0011 and 0012. They validate the current index and paging schema without changing production.

### Account-wide usage reporting

- Coverage is checked across the D1 Insights databases endpoint for the exact UTC window and returned database count, with a 1,000-database truncation guard. The reconciliation includes all batches and databases with usage, including deleted databases.
- Cloudflare publishes no maximum reporting delay or completeness watermark. The reconciler therefore labels the snapshot `estimated`, uses the conservative tail estimate and preserves the 25% reserve. Database coverage is enforced; provider-certified temporal completeness cannot be claimed.

### Production migration state

- Migration 0010 was applied and its recovery indexes verified in workflow run [52675610715](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52675610715).
- Migration 0011 was applied and its pending-submission index verified in workflow run [52677997669](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677997669).
- Migration 0012 is merged through PR #1634 but has not been dispatched or applied. Fresh explicit approval and current account-wide headroom evidence are still required. Do not deploy paging-dependent Worker code before 0012 is applied and verified.

### Exact-head validation

All six required workflows passed on `60702a5665ff79acd6b9ee5a3d93c6c3d549e1ad`:
- Rusty source CI: 2,822 passed, 0 failed; 199 workflow tests and 11 YAML checks passed.
- Fast PR feedback passed.
- First-pass writing regression passed.
- Offline verification regression passed.
- Independent Cron wake watchdog passed.
- Offline CPU profile passed (diagnostic only).
- Production builds were byte-for-byte identical and isolated deployment dry-runs passed.

PR #1611 remains draft, open and unmerged. No live Cloudflare/D1 query, migration 0012, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed in this validation.

## 2026-12-31T02:27:51.921Z UTC — latest scheduled account-wide D1 snapshot freshness

- Latest successful scheduled poller run: [52880234641](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52880234641), completed at `2026-12-31T01:39:26.995Z`.
- Provider response: snapshot status `unverified`, completeness status `unverified`, no completeness watermark, 141,074 account-wide rows read, 1,546 rows written, one database with usage, zero non-Rusty database usage, and no snapshot regression.
- At `2026-12-31T02:27:26Z` this snapshot was 48 minutes old, exceeding the governor's 25-minute maximum age. It is historical evidence only; the governor must not treat it as a current admission snapshot.
- The existing poller schedule is `10,40 * * * *`; the next natural scheduled slot is 02:40 UTC. No manual workflow dispatch or direct Cloudflare query was performed. Keep migration 0012 and new D1 work gated until a fresh successful scheduled snapshot is available.


## 2026-12-31T03:59:57Z UTC — snapshot freshness aligned with poller cadence

- Pre-change audit: `docs/evidence/2026-12-31-d1-snapshot-freshness-cadence-prechange.md`.
- The scheduled account-wide D1 poller runs every 30 minutes (`10,40 * * * *`). The prior 25-minute snapshot age bound could reject a normally refreshed snapshot before the next scheduled poll completed.
- Candidate governor freshness is now 35 minutes. Since the Insights window ends five minutes before retrieval, this accommodates a 30-minute retrieval cadence while retaining a strict stale rejection after the bound.
- The conservative estimated tail horizon increases from 30 to 40 minutes (five-minute window offset + 35-minute max age); multiplier x2, daily working ceilings and 25% provider reserve are unchanged.
- Regression coverage accepts exactly 35 minutes, rejects 35 minutes plus one millisecond, and asserts the 40-minute tail horizon.
- This does not make the current stale snapshot fresh. A new successful natural scheduled reconciliation is still required before admission. No poller dispatch or live Cloudflare request was made.
- Post-change audit: `docs/evidence/2026-12-31-d1-snapshot-freshness-cadence-postchange.md`. Exact-head CI result must be recorded after it completes.
