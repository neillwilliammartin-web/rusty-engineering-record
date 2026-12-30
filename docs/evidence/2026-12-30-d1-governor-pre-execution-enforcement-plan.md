# D1 governor pre-execution enforcement plan

**Recorded:** 2026-12-30T01:34:00Z UTC  
**Status:** proposed offline implementation design; not yet coded, merged or deployed  
**Base:** deployed release source `b5e0248095ff46fc4933b48b5b759b023c206d50`

## Evidence used

- The 2026-12-29 database-level D1 Insights total was 6,389,923 rows read.
- Four consecutive 30-minute windows on 29 December each used 1.52–1.61 million rows read. The old broad `action_owners` recovery CTE appears in the sampled query diagnostics for that same period.
- The deployed source has replaced that broad recovery query with the bounded owner-first path. It is absent from the 30 December top-query sample.
- The first two substantive post-release windows used 43,319 and 51,347 rows read. The latter completed by the 01:30 UTC follow-up. These are observations, not a proven maximum.
- The 3,750,000 read / 75,000 write working ceilings leave 1,250,000 reads and 25,000 writes below the published Free limits.

## Implemented candidate enforcement model

1. **Account-wide snapshot:** the separate 15-minute GitHub Actions reconciliation workflow is merged to the default branch in PR #1615. It reads the billing-aligned D1 database Insights endpoint and stores one account snapshot in the existing Rusty production `rusty_runtime_records` table. It adds no Cloudflare API call to a natural heartbeat. Reserve 100 D1 reads and 5 writes per poller run; at 96 runs/day this is at most 9,600 reads and 480 writes. First scheduled production run is still to be verified.
2. **Preflight reservation:** implemented in `readOperationModePreflight`. It reserves capacity atomically before creating a Workflow instance, using the natural heartbeat ID and UTC slot. The reservation includes the preflight meter and governor bookkeeping reserve. If the account snapshot is missing, stale, regressed or malformed, the required Workflow binding is unavailable, or the reservation cannot be made, the heartbeat is held before normal D1 work.
3. **Conservative heartbeat reservation:** provisionally reserve up to 2,000,000 rows read and 20,000 rows written for one in-flight heartbeat. This is based on the historical 1.61m worst 30-minute window plus margin. It is a temporary reservation, not a charge: successful settlement releases unused capacity. This prevents two worst-case heartbeats from being admitted concurrently against the same remaining balance.
4. **Pre-execution step guard:** implemented through `createD1MeteredWorkflowStep` and `runResearchWorkflowInstance`. Before each new durable Workflow callback (not on replay), read the latest account-wide snapshot row from Rusty's D1 record table, meter that read inside the durable step envelope, and check the maximum of the refreshed account total and the preflight estimate plus current heartbeat usage. Enforce both the 3.75m / 75k daily working ceilings and the 500,000-read / 10,000-write provider guard. Use dynamic pacing across all 48 natural slots: each heartbeat reserves the smaller of its equal share of the remaining 3.75m-read / 75k-write working allowance or a 200,000-read / 4,000-write burst ceiling. That reservation includes preflight (200 reads / 5 writes), work, finalization and settlement (100 reads / 5 writes). Per-step bounds are 30,000 reads / 500 writes for initialization/recovery, 15,000 reads / 250 writes per ordinary work unit, and a 10,000-read / 150-write finalization reserve (9,900 / 145 for the finalization step itself). A single in-flight heartbeat reservation is allowed. Before every new durable callback, refresh the latest account-wide snapshot and meter that read in the step envelope; enforce the per-slot reservation and the 3.75m / 75k daily working ceilings. Unknown step classes or incomplete metadata fail closed before the callback.
5. **Step settlement:** each durable step's exact D1 usage is recorded in its Workflow envelope and aggregated in the in-memory heartbeat meter. The aggregate is checked before the next new step. A separate D1 ledger update after every step is deliberately not implemented because it would add extra D1 writes. If the Workflow crashes before final settlement, its reservation remains pending and blocks further work; this is fail-closed but is a remaining recovery/availability limitation.
6. **Workflow settlement:** implemented after normal finalization and in the caught-failure path. Settlement is idempotent, replay-safe, and preserves the cross-midnight :45 carryover even if one side of the two-record update succeeds and the other conflicts. If settlement cannot be confirmed, the reservation remains protected.
7. **Daily stop:** implemented. Deny new heartbeat reservations when the account-wide estimate plus the maximum heartbeat reservation exceeds the 3.75m/75k working ceilings. This is a genuine resource hold; do not disguise it as a successful heartbeat.

## Why dynamic slot pacing replaces the fixed large reservation

The historical largest half-hour window was about 1.61m rows read, and the old recovery query has since been narrowed. Current query-level Insights on 30 December show the largest sampled query at 41,750 rows across 83 executions, with the other main recovery and discussion queries also in the low thousands per execution. These are sampled query figures, not a daily balance or a guarantee. A fixed 2m reservation could let a small number of heartbeats consume most of the day's budget. The governor therefore divides the remaining working allowance across the remaining 48 natural slots, permits a bounded burst up to 200k reads / 4k writes, and stops each step before its reservation or daily working ceiling is crossed. The 1.25m-read / 25k-write headroom remains protected.

## Hot-path query review

A read-only production query-plan review was completed at 2026-12-30 01:56 UTC. Public-comment history, the dynamic 72-hour discussion selection and pending usage-reservation recovery already use their intended indexes. Held-job recovery and pending public-action submission selection still begin from broad indexes, so two partial-index improvements are proposed separately in PR #1616. That PR is deliberately not part of this Worker release because the guarded release workflow rejects D1 migration files. No production schema change has been applied.

## Validation and remaining release gates

- No Workflow instance is created before a successful atomic reservation.
- A/B or duplicate scheduled invocations cannot reserve the same balance twice.
- Initialization/recovery, work-unit, finalization, failure-report and settlement bounds are checked before callbacks.
- Unknown step names or unknown D1 metadata fail closed without repeating public actions.
- A completed step is not repeated on Workflow replay.
- Cross-midnight carryover remains correct after partial-write/replay orderings.
- The poller and governor's own D1 reads/writes are included in the same budget.
- Offline tests cover dynamic slot allocation, the 200k / 4k per-heartbeat burst ceiling, 30k initialization and 15k work-unit bounds, fresh account-wide snapshot refresh, per-step envelope metering, snapshot regression, one-in-flight reservation, missing snapshots, settlement and poller row budgets.
- No extra Cloudflare API request is added to a natural heartbeat, no new D1 database is created, and no production schema migration is introduced.
- The first scheduled poller run on `main` must succeed before the production Worker release.
- Final source CI, writing regression, offline CPU profile and fast PR feedback must all pass on the exact release head.

## Safety decision

The governor is implemented in the consolidated candidate PR #1611 but is not yet deployed. The production config enables it only when that candidate is released. The poller schedule is merged to `main` in PR #1615; its first scheduled run and token permissions still need verification. No production D1 migration or schema change is required. The existing Worker remains unchanged until the exact candidate checks pass and the poller snapshot is confirmed. A pending reservation after an abrupt Workflow crash remains a known fail-closed availability limitation; do not release it without reliable evidence that the Workflow did not execute.


## 2026-12-30T03:56:00Z UTC — bound the dynamic discussion-candidate input scan

A fresh source review found that `getNextDiscussionCandidateWorkUnit` used the indexed 72-hour creation-time range but sorted every matching row by JSON score before returning only one or twelve. The result count was small, but the index range itself had no hard row ceiling. The current production window contained 338 candidate rows; that observation is not a future maximum.

The consolidated candidate now limits the ordered source window before applying JSON eligibility and ranking:
- Profile A: at most 2,000 newest candidate rows.
- Profile B: at most 24 newest candidate rows, matching its existing fallback selection limit.
- The existing 72-hour source-time eligibility check, prompt-revision retry rules, completed-work-unit exclusions, score ordering and community-diversity ranking still apply within that bounded window.
- This aligns the primary D1 selector with the already-existing fallback policy (2,000 for A / 24 for B) while ensuring the SQL cannot sort an unbounded 72-hour candidate range.

Offline regression coverage uses a high-volume fixture with 3,000 stale candidates and 1,000 fresh candidates, and asserts that the indexed source window is capped before JSON filtering/ranking. The change is candidate-only; it has not been deployed.


## 2026-12-30T03:58:00Z UTC — exact candidate CI failure and fixture correction

The offline CPU profile for candidate commit `bed57588b0373191033b23d4a860fa7264a194c6` failed one research-repository adapter assertion after the bounded candidate-window parameter was added. The query correctly received the new 2,000-row source-window limit; the older adapter test still expected the previous parameter list.

**Correction:** update only the expected parameter fixture to include the new limit. No production logic was changed in this correction. The exact source CI and offline CPU profile must pass again on the new head before the candidate can be marked ready.

The high-volume candidate test also now places fresh records after stale records in the indexed creation order, proving that the bounded 2,000-row source window retains fresh eligible candidates while excluding stale source-time candidates. Profile B uses the existing 24-row fallback ceiling.

No production D1 write, migration, Worker setting change, deployment, synthetic heartbeat, manual Workflow trigger or public Moltbook action was performed.


## 2026-12-30T05:01:19.233Z UTC — expanded source-level SQL inventory (offline)

Reviewed the exact PR #1611 candidate source at head `1ee9c5e587b361977ff931d1103b2ed28dfdc324`. This is a source-only review; no production D1 query, EXPLAIN, migration, Worker call or Cloudflare API request was made.

### Confirmed operations that still lack a defensible pre-execution ceiling

| Source location / operation | Current narrowing | Remaining cost question |
|---|---|---|
| `src/persistence/d1-heartbeat-repository.js:227` — previous action intents for one parent | Equality on `record_type` and `parent_id`, ordered by attempt number | No per-parent attempt ceiling. The parent index narrows the lookup but does not cap how many attempts can exist. |
| `...:484-518` — post-submission/day aggregate | Day/state predicates and a join to the matching intent | Must prove the day/state index bounds every row entering the aggregate and that the intent join is one exact-key lookup per candidate. |
| `...:589-626` — pending usage and community reservations during stale-run recovery | Status/time predicates, owner joins and ordering | No result limit. The OR conditions and owner join need a proven index range and maximum candidate count; community owner extraction uses string functions. |
| `...:635 onward` — action-owner recovery CTE | Some owner branches are capped at 2,000; owner-first parent index is forced | The cap applies to selected owner branches, not automatically to every supplied owner or every intent per owner. The final CTE/join cardinality must be bounded. |
| `...:1378-1405` — action states for up to 500 job IDs | Input IDs are chunked to 90 and indexed by parent | Each parent can still have an unbounded number of intent attempts; the SQL result has no per-parent or total row cap. |
| `...:1411-1450` and `1481-1510` — public action history/comments | Newest 2,000 intents selected before JSON filtering and outcome joins | Candidate scan is capped, but the exact ordering index and at-most-one outcome lookup per intent must be verified against the live schema. |
| `...:1696` — pending notification comment cursors | Result LIMIT and type predicate | `json_extract(payload_json,'$.retry')` is residual filtering; the number of type rows examined before filling the limit is not bounded by the returned-row cap. |
| `...:2206 onward` — pending usage reservation for a job | Newest 2,000 open reservations then exact job/bucket filter and LIMIT 2 | A 2,000-row source cap bounds this query's candidate count, but it can miss older matching reservations and therefore needs a correctness review as well as an index proof. |

Research repository source review at `src/research/d1-research-repository.js` confirms:
- `listResearchRecords` builds optional kind/lane predicates and applies LIMIT after ordering; the known `kind='rss-item', lane='rusty_self'` caller can scan many same-kind rows from other lanes because the checked-in kind index does not include lane.
- `listLearningRecords` orders by `observed_at DESC,id DESC`; the checked-in index does not include the ID tie-breaker.
- `completeDiscussionDiscovery` and `deleteDiscussionDiscoveryCheckpoints` both delete source checkpoints using `substr(id,1,?)=?` with an OR exact-ID branch. No bounded prefix scan is proven by the current source.
- The candidate-window CTEs cap selected rows before JSON eligibility/ranking, but each CTE's source range and subsequent joins still need explicit plan/cardinality proof.

### Metering limitation confirmed

`src/worker/d1-metered-workflow-step.js` invokes `beforeStep` before the business callback and preserves D1 metadata for replay, but the wrapper itself does not inspect SQL text or deny an individual D1 statement before execution. The D1 `rows_read` / `rows_written` metadata is available only after the D1 operation returns. Therefore step reservations and aggregate checks remain admission controls and post-operation accounting, not per-query hard caps.

### Required next implementation gate

1. Trace all runtime D1 call paths, including repositories created by the Worker runtime factory, governor bookkeeping, and any direct `db.prepare` calls outside the two reviewed repositories.
2. Assign every reachable statement a stable fingerprint and operation class; identify all parameter-dependent SQL shapes.
3. For each read, prove an upper bound on index entries/candidates examined, joins performed and rows returned using the exact production schema/index definitions. For each write, prove the maximum rows changed.
4. Add an enforced pre-execution allowlist or redesign each unbounded query into a bounded indexed operation. Unknown fingerprints and parameters outside proven bounds must be refused before `.all()`, `.first()`, `.run()`, `.batch()` or `.exec()` reaches D1.
5. Keep returned D1 metadata as secondary reconciliation. Add fake-D1 tests asserting the underlying D1 method is never called for unknown or over-budget statements, plus boundary tests for every allowed fingerprint.
6. Review any required index changes as separate guarded migrations, not inside the Worker release PR. Do not use live EXPLAIN or production D1 experiments without fresh explicit authorization.

**Decision:** PR #1611 remains draft/open and unreleased. Passing general CI does not satisfy this query-level safety gate. No production or public activity was performed.


## 2026-12-30T05:01:43.718Z UTC — runtime D1 path and remaining repository inventory

The runtime wiring was traced offline:
- `src/worker/runtime-factory.js` creates `createD1HeartbeatRuntime` with the Worker DB binding.
- `src/persistence/d1-heartbeat-runtime.js` wraps that binding once with `createMeteredD1Database`, then passes the metered binding to the heartbeat repository, research repository and community-action budget repository.
- `src/worker/index.js` separately wraps the binding for preflight and the initial operation-mode read.
- `src/worker/research-workflow-instance.js` wraps the binding for Workflow-step metering and D1 governor settlement/snapshot reads.
- `src/persistence/d1-usage-meter.js` records row metadata after `.all()`, `.run()`, `.first()` (implemented as `.all()` to retain metadata), `.batch()` and `.exec()`. It has no SQL fingerprint, parameter-bound or query-plan admission check.

This confirms the reviewed repositories are on the metered path; it does **not** make their SQL bounded before execution.

### Additional repository findings

| Source | Operation | Current bound / concern |
|---|---|---|
| `src/research/d1-community-action-budget.js:181-185` | Read back community reservations for a JSON array of keys after status updates | Result cardinality is tied to caller-provided `allKeys`; the input array length and uniqueness need an explicit hard cap before query execution. |
| `...:239-245` | Daily budget aggregate grouped by bucket | Filters by `day_utc`, but scans the day's reservation population. Prove the day index and a maximum candidate count; a result with only a few groups is not a scan bound. |
| `src/persistence/d1-daily-governor.js:445-453` | Read snapshot/current/next governor records | Three exact composite-key alternatives; potentially bounded to three rows if the production unique key/index is confirmed. |
| `...:471-486` | Read latest account snapshot | Exact `record_type,record_id` lookup with LIMIT 1; prove the composite key index. |
| `...:497-506` | Insert or compare-and-swap update governor state | Exact composite-key insert/update; maximum one row changed if the unique key is confirmed. |

The Worker preflight's direct operation-mode read is also an exact `record_type,record_id` lookup with LIMIT 1. The Workflow's latest-snapshot read and governor settlement use the same metered binding.

### Query inventory classification

The current review can now separate:
- **Candidate-bounded:** fixed candidate windows (for example 2,000 recent intents or pending submissions) where the SQL applies the LIMIT before residual JSON predicates and joins. These still need exact production index and join-cardinality proof.
- **Key-bounded candidates:** exact primary/composite-key lookups and compare-and-swap writes. These can be admitted only after the relevant unique/index definitions and maximum one-row effect are confirmed.
- **Input-bounded candidates:** JSON-array lookups and IN-list queries. These require a strict input-size cap before D1 execution, not merely a chunking convention at one caller.
- **Unbounded or not-yet-proven:** per-parent attempt history, stale-run pending reservation scans, community reservation recovery, residual JSON-filter scans, and research cleanup prefix scans. These remain blocked until redesigned or bounded by a proven index range/cardinality ceiling.

**Next offline task:** complete the caller/parameter trace for every `createD1HeartbeatRepository`, `createD1ResearchRepository`, `createD1CommunityActionBudgetRepository` and `createD1DailyGovernor` method used by the scheduled path. Produce one allowlist entry per stable SQL fingerprint with its parameter constraints, production index, maximum examined/changed rows and proof test. Do not treat the runtime wrapper or the current per-step reservations as a substitute.

**Decision unchanged:** PR #1611 remains draft/open. No live Cloudflare access, production D1 query, migration, Worker deployment, synthetic heartbeat or public Moltbook activity was performed.


## 2026-12-30T05:03:27.562Z UTC — additional aggregate and notification query risks

A further exact-source pass covered the remaining usage-ledger and community-budget SQL. It found additional query families where a small result set does not prove a small scan:

| Source / method | SQL shape | Why a post-query row counter is too late |
|---|---|---|
| `src/persistence/d1-heartbeat-repository.js` — `reserveUsage` | Conditional INSERT with multiple day-wide SUM/GROUP BY subqueries over `rusty_usage_reservations`, `json_each(chain_json)`, and `rusty_community_action_reservations` | The INSERT may inspect every reservation for the UTC day, then return only one changed-row count. The number of bucket rows returned is not the number examined. |
| Same repository — `getBudgetSnapshots` / `getBudgetSnapshot` | Daily aggregates over usage reservations expanded through `json_each(chain_json)`, plus legacy community rows | Grouping produces few output rows while input cardinality grows with every reservation. A day predicate needs a verified leading index and an explicit candidate ceiling. |
| Same repository — `getAiUsageReport` | Daily reservation aggregate grouped by derived purpose/status/usage source; purpose is calculated from `job_id` string expressions | Output groups are small, but all matching AI reservations for the day can be read. The `day_utc` range needs a hard candidate cap and overflow handling. |
| `src/research/d1-community-action-budget.js` — `reserveCommunityAction` and snapshot methods | Conditional insert and SUM/GROUP BY over reservations for a day/bucket | Daily bucket totals do not bound the number of reservation rows examined. The JSON-array readback also depends on caller-supplied key-array size. |
| `src/persistence/d1-heartbeat-repository.js:1697` — pending notification comment cursors | Type filter plus residual `json_extract(payload_json,'$.retry')=1`, ordered by update time with LIMIT | LIMIT caps matching output, not the number of type rows examined while the JSON retry predicate is evaluated. |
| Same repository — `reserveUsage` shared comment guard | Correlated day-wide SUM of comment-reply usage reservations and community reservations | The two aggregates are executed as part of a single conditional insert; the returned D1 change count cannot prevent an expensive scan. |
| `src/research/d1-research-repository.js` — candidate selection | Indexed kind/time candidate CTEs followed by JSON eligibility tests and score/freshness sorting | The existing 72-hour range has an evidence-based 1,440-record ceiling in the current product model, but that ceiling must be enforced as a source-query limit with overflow detection, not only stated in a comment or design document. |

### Safe bounded-query pattern to evaluate offline

For an index-backed range, a candidate window of `MAX_CANDIDATES + 1` can make the cost finite: the query reads no more than that many index entries, and the extra row signals overflow. The caller must fail closed on overflow rather than silently aggregate or process a truncated subset. This pattern is valid only if:
- The WHERE and ORDER BY are supported by the leading index columns, so the engine can stop after the bounded window rather than scanning a residual-filtered population.
- Every join after the window has a proven one-row or separately bounded cardinality.
- The maximum parameter list and JSON-array size are checked before preparing or executing the statement.
- Aggregate totals are marked unavailable/unsafe when the overflow sentinel is present; they must never be presented as complete.
- Writes that depend on the aggregate are refused when the preflight candidate window overflows.

This is a design pattern for offline implementation and testing, not evidence that the current SQL is bounded. No query was changed in this pass.

### Current release decision

The source now has four distinct cost classes: exact-key operations, index-backed bounded candidate windows, parameter-bounded IN/JSON-array operations, and daily/history aggregates or residual-filter scans that are still unproven. The last class cannot be admitted by the current meter. A generic query allowlist cannot safely be filled from SQL text alone; each entry needs caller/parameter constraints, exact schema/index proof, and a fake-D1 boundary test.

PR #1611 remains draft/open. No production D1 query, migration, Cloudflare API call, Worker deployment, synthetic heartbeat, or public Moltbook action was performed.


## 2026-12-30T05:04:01.855Z UTC — index-definition correction and query-cost refinement

A cross-check against the exact historical migration files 0001–0009 refined the previous risk classification:

- `rusty_runtime_records` has the primary key `(record_type,record_id)`, plus partial/composite indexes for type/created ordering, parent/attempt history, day/bucket/state, pending notifications and retry cursors.
- `rusty_usage_reservations` has day-leading indexes `(day_utc,bucket,status)` and `(day_utc,status)`, plus the partial pending/unknown created-time index.
- `rusty_community_action_reservations` has `(day_utc,bucket,status)`, plus the partial pending/uncertain created-time index.
- Migration 0008 defines `idx_rusty_runtime_notification_retry_cursor` with the exact partial predicate `record_type='notification_comment_page_cursor' AND json_extract(payload_json,'$.retry')=1`, ordered by `updated_at,record_id`. Therefore the pending-retry query at heartbeat-repository line 1697 is not automatically an unbounded residual-filter scan; it is a candidate for a finite index-backed LIMIT. It still needs an exact production EXPLAIN and a bound on the returned cursor count.
- The day-ledger aggregates do have day-leading indexes. That proves an indexed day range is available, not a finite maximum number of rows in that range. Their cost remains unproven until the source query enforces a candidate ceiling or the number of reservations per day is independently hard-capped.
- The community budget index starts with `day_utc,bucket,status`, which matches the daily bucket filter used by the community budget queries. However, released reservation rows are retained, so the daily public-action limit alone does not prove a ceiling on all historical reservation records for that day unless the reservation lifecycle also caps/reclaims released attempts safely.
- The research composite gap remains: `idx_rusty_research_kind_created_id(kind,created_at DESC,id DESC)` and `idx_rusty_research_lane_created(lane,created_at DESC)` exist, but neither gives a single ordered range for the combined `kind=? AND lane=? ORDER BY created_at DESC,id DESC` shape. `idx_rusty_learning_observed(observed_at DESC)` also lacks the ID tie-breaker.

This correction narrows the claims: an existing suitable index can make a query's LIMIT meaningful, but an index definition alone does not prove a hard row count if the range itself can grow without a source-enforced ceiling. No live EXPLAIN was run in this pass.

### Next implementation candidates, ordered by safety leverage

1. Add a bounded source window plus overflow sentinel to day-wide reservation aggregates. The query must use the day-leading index, read at most `MAX+1` candidate records, and return an explicit unsafe/overflow status rather than an incomplete total.
2. Add strict maximum sizes for every caller-provided ID/JSON array before D1 prepare/bind; test that oversized input is refused before the underlying D1 method is called.
3. Add the missing research composite indexes only if offline EXPLAIN shows they remove residual filtering/sorting and their storage/write overhead is acceptable. Keep those migrations separate from the Worker PR.
4. Add exact EXPLAIN assertions for the notification retry cursor and every newly admitted query fingerprint.
5. Do not treat the daily aggregate output row count, D1 result LIMIT, or a currently small production population as a maximum scan-cost proof.

**Release remains blocked.** PR #1611 is still draft/open, and no production D1 or Cloudflare resource was accessed or changed.


## 2026-12-30T05:04:43.648Z UTC — add offline regression for notification retry index

Added a focused test to `tests/persistence/d1-heartbeat-repository.test.js` on the candidate branch. It exercises `listPendingNotificationCommentPageStates(25)`, captures the exact SQL and bound values, and checks the local SQLite query plan uses `idx_rusty_runtime_notification_retry_cursor` rather than scanning `rusty_runtime_records`. The test also checks the requested 25-row limit is passed to the query.

This is a test-only change. The source query and production schema were not changed. The migration definition was reviewed in 0008; the test checks the actual prepared statement against the same in-memory migration fixture.

The test has not yet been executed on the latest candidate head. GitHub currently reports no workflow runs or combined status for the latest audit commits, so the regression must remain **unverified** until a fresh exact-head CI run is available. No workflow was manually dispatched.


## 2026-12-30T05:05:34.035Z UTC — supporting research index migration PR opened

Opened draft PR #1633 against `main` for migration 0012, based on the offline SQLite query-plan evidence. It adds the research `(kind,lane,created_at DESC,id DESC)` index and the learning `(observed_at DESC,id DESC)` index, replacing the redundant single-column learning index.

This is a separate schema-only PR because the guarded Worker release rejects migration changes. It is not merged or applied. No Cloudflare resource was accessed or changed. Before any live application, production table size and account-wide D1 usage must be checked, index build cost estimated, and fresh explicit authorization obtained for the live migration.

The notification retry index regression was added to the Worker candidate test suite in commit `df456d1a0beebce955aa23a6d1575a59ffede9b3`. The audit/test follow-up commit chain now ends at the latest candidate head recorded by PR #1611; exact-head CI has not yet reported results for these latest commits.


## 2026-12-30T05:05:50.169Z UTC — migration syntax and PR validation checkpoint

- Executed migration 0012 against an isolated in-memory SQLite schema matching the two target tables and their existing indexes. Both CREATE INDEX statements and the redundant-index DROP completed successfully.
- Re-ran offline EXPLAIN before/after migration: the combined research filter now uses both `kind` and `lane` in the index search; the learning listing no longer needs a temporary B-tree for the ID tie-breaker.
- Supporting schema PR #1633 is open as draft against `main`, head `0783eb2c1783ed9cc244c96021ea87e5470820cc`. Its Rusty source CI run `52683939987` is queued; no result is claimed yet.
- Consolidated Worker PR #1611 remains open/draft at head `64e71ae4ab7d572d3050fd0c89b6efacf5a50fc6`. GitHub currently reports it mergeable, but there are no workflow runs or combined status checks attached to this latest head. The earlier passing checks apply only to earlier candidate commits.
- No production migration or Cloudflare API call was made. Fresh explicit authorization and a resource-cost review remain required before applying migration 0012.


## 2026-12-30T05:08:04.620Z UTC — reservation-ledger call-frequency and failure-amplification trace

The current call graph was traced from the production Workflow report path and the legacy scheduled-runtime path.

### Normal report path

For one completed Workflow heartbeat, `runResearchWorkflowInstance` calls:
- `getBudgetSnapshots(reportAt)` once.
- `getAiUsageReport(reportAt)` once.
- `getCommunityActionBudgetSnapshot(reportAt)` once.

The first two each scan the day's usage-reservation range; the community snapshot scans the day's community-reservation range. These are separate queries, so one report can perform three day-wide aggregate scans. The Workflow report uses one combined budget query; it does not fan out per bucket.

### Legacy scheduled-runtime path

The legacy runtime's `resourceSnapshot(at)` calls `getBudgetSnapshots(at)` once. If that method throws a non-D1-quota error, it currently falls back to `getBudgetSnapshot(bucket,at)` once for each missing bucket. This can repeat the same usage-ledger scan for every bucket, turning one failed aggregate into up to one scan per bucket, plus the AI usage report. This is avoidable amplification.

If the combined snapshot succeeds, there is no per-bucket fallback. If the method is absent, per-bucket fallback is a compatibility path and must be considered separately from the production D1 repository, which implements the combined method.

### Reservation write path

`runHeartbeat` calls `reserveUsage(bucket,1,job.id,now)` for each AI-backed public action that reaches the reservation stage. The number of calls therefore follows eligible AI-backed jobs selected in the heartbeat, not the number of SQL statements in a fixed single batch. The user-facing public-comment cap of three per heartbeat bounds ordinary comment submissions, but it does not by itself bound all post, notification, repair, verification, or research-writing reservation attempts.

Each reservation insert currently contains:
- A daily usage-ledger aggregate over every `rusty_usage_reservations` row for that day, expanded by `json_each(chain_json)`.
- For comment-reply reservations, a second daily community-reservation aggregate.
- For the AI-community parent bucket, a legacy-community union and anti-join.
The statement can be executed once per eligible action, so the same day-wide ledger can be re-read repeatedly within one heartbeat.

The community reservation insert similarly includes one daily community aggregate and, for ordinary comments, two shared-ledger aggregates. If the initial conditional insert fails, the code then performs a reservation readback, a community snapshot, and (for ordinary comments) another shared-usage aggregate. This failure/limit path can repeat scans.

### Consequence and safe next change

The next code change should remove the legacy runtime's per-bucket fallback when the combined snapshot method exists but fails. It should return explicit unknown snapshots for all buckets and retain the existing fail-closed reporting behaviour. Per-bucket fallback should only run when the combined method is genuinely unavailable. Add an offline test proving one failed combined read results in zero per-bucket reads.

Separately, the usage/community reservation aggregates need a bounded candidate-window design. A fixed `MAX_DAILY_RESERVATION_ROWS + 1` index-backed window should return an explicit overflow signal; all budget totals and any new reservation must be refused on overflow. The extra sentinel row distinguishes a complete bounded day from a truncated one. Do not silently aggregate a partial window. The maximum must be chosen from documented workload bounds and tested against the actual day-leading indexes, not guessed from the current small table population.

No code behaviour was changed in this pass. PR #1611 exact-head checks are now all green on `1cc5ed889b214159d3896fa62c76495eb7612f48`; this does not clear the query-cost blocker. No live Cloudflare/D1 calls, migrations, deployment or public Moltbook activity occurred.


## 2026-12-30T05:08:46.215Z UTC — remove repeated snapshot fallback scans

Implemented the failure-amplification reduction in the legacy scheduled runtime:

- Extracted `readHeartbeatResourceSnapshot(repository, limits, at)` as a directly testable helper.
- If the combined `getBudgetSnapshots` method exists but fails, all bucket snapshots are marked unknown for that report. The runtime no longer falls back to one day-wide aggregate per bucket.
- Per-bucket compatibility reads remain available only for repositories that genuinely do not implement the combined method.
- D1 daily-row-limit errors still propagate immediately; they are not converted into ordinary unknown snapshots.
- Added two offline unit tests for failed-combined-reader behaviour and absent-combined-reader compatibility. The tests call the pure resource-snapshot helper directly; they do not execute or replay a heartbeat.

This removes a possible repeated-scan multiplier from the legacy path. It does not bound the initial combined query or the independent AI/community daily aggregates. Those remain under the pre-execution cost gate.

The code change has not yet passed exact-head CI. PR #1611 remains draft/open. No live Cloudflare/D1 call, migration, Worker deployment, synthetic heartbeat or public Moltbook action occurred.


## 2026-12-30T05:09:04.729Z UTC — owner confirms Cloudflare allocation is exclusively Rusty's

The owner clarified that all Cloudflare account resources and allowances are now for Rusty only. No capacity is to be reserved for another user or project. This supersedes older assumptions that other projects would continue consuming the account allocation.

Continue to measure actual usage across every account database and workload; the governor must use the full account allowance as Rusty's available allocation, less its safety reserve. Historical inventory observations remain valid only for their recorded timestamps. Do not query or modify the separate Barry Onions project or its resources.


## 2026-12-30T05:09:45.612Z UTC — bounded day-window planner proof

A local in-memory SQLite schema matching the existing migration definitions was used to test a candidate-window shape:

```sql
SELECT id, chain_json, status, estimate, actual, usage_source
FROM rusty_usage_reservations
WHERE day_utc = ?
LIMIT ?;
```

and:

```sql
SELECT idempotency_key, bucket, status, amount
FROM rusty_community_action_reservations
WHERE day_utc = ?
LIMIT ?;
```

With the current indexes, local `EXPLAIN QUERY PLAN` reports:
- Usage reservations: `SEARCH ... USING INDEX idx_rusty_usage_day_status (day_utc=?)`.
- Community reservations: `SEARCH ... USING INDEX idx_rusty_community_budget_day_bucket_status (day_utc=?)`.

This shows a `LIMIT MAX+1` candidate window can stop on a day-leading index rather than sorting or scanning the entire table. It is local SQLite planner evidence, not production D1 EXPLAIN.

### Proposed enforcement shape (not yet implemented)

Use a materialized CTE selecting at most `MAX_DAILY_RESERVATION_ROWS + 1` records for each day-ledger table. Compute candidate count before expanding `chain_json` or aggregating. If the sentinel row is present, return explicit `unknown/overflow` and refuse any new reservation whose decision depends on that ledger. If the candidate count is within the cap, aggregate only the materialized candidate set. Use the same bounded candidate CTE for the shared comment guard and legacy-community calculation; do not run a second unbounded aggregate against the base table.

The cap value is deliberately not selected yet. It must be reconciled with real Rusty workload bounds, the 48-slot pacing, all AI reservation purposes, and the 3.75m/75k working ceilings. A cap that is too low could cause unnecessary holds; a cap that is too high could spend excessive reads on every heartbeat. No live row counts were read to choose it.

For community reservation inserts, bound both the community and shared usage candidate sets before evaluating their sums. On overflow, do not return a daily-limit estimate from a truncated set; return an explicit unsafe/unknown result and refuse the reservation.

This is the next major implementation gate after the snapshot fallback fix. No production query or migration was executed.


## Additional unbounded job-list paths — 2026-12-30T05:58:13Z UTC

Source review of `src/persistence/d1-heartbeat-repository.js` found two further selectors that remain outside the proven candidate-window set:

- `listOpenJobs(limit=500)` uses a result `LIMIT` after compound queued/deferred/held/completed state, JSON and correlated `EXISTS` qualification, then sorts by priority and `COALESCE(scheduled_at,created_at)`. The current query has no `MAX+1` candidate sentinel before those filters.
- `listDueJobs(at,limit=100)` constructs `eligibleSql` with multiple state/JSON/correlated-subquery branches, then runs fresh and recovery variants with `LIMIT`. No complete worst-case examined-row proof or exact production index plan is recorded for these variants.

The existing `idx_rusty_runtime_jobs_due(record_type,state,priority,scheduled_at,next_attempt_at)` narrows state/priority ranges, but does not by itself prove the compound eligibility predicates or `COALESCE` ordering are bounded before the result limit. Keep both selectors as hard release blockers until each has an indexed candidate window with overflow refusal and offline EXPLAIN proof, or a universal D1 pre-execution guard that enforces an audited finite bound before the D1 method executes. Do not rely on the result LIMIT alone.
