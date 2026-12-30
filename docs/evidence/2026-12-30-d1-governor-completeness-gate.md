# D1 account-wide completeness gate: no safe release proof available

**Recorded:** 2026-12-30T04:26:00Z  
**Candidate:** PR #1611.  
**Decision:** Keep open as draft; do not merge or deploy.

## Provider evidence

The Cloudflare D1 Insights OpenAPI response exposes a requested `query_window`, result count, and per-database usage totals. It does not expose a maximum reporting delay or a completeness watermark. Cloudflare documentation describes data as available a few minutes after a batch, without a documented maximum. An echoed requested `query_window.to` proves only the requested interval, not that all batches through that instant have arrived.

## Account workload inventory

A read-only account inventory found 30 Worker scripts. In addition to `rusty-moltbook-live`, D1 bindings exist on AI Commercial Factory Workers, Barry Onions test/workload Workers, and a Rusty isolated test Worker. The Barry workload-test Worker has a scheduled trigger every 30 minutes. These projects were not modified. In the account-wide Insights window from 00:00 through 04:20 UTC, only Rusty's primary D1 database reported usage: 527,202 rows read and 4,979 rows written. This is a historical observation, not a future upper bound for the other D1-bound Workers.

## Safety conclusion

Rusty's local D1 meter can bound the production Worker path, but it cannot bound account-wide consumption from other active D1-bound Workers that are outside this candidate and must remain untouched. A fixed 25% reserve does not mathematically guarantee Free-plan headroom if those consumers can use the remaining allowance while Insights is delayed.

No provider completeness proof and no independent account-wide work bound have been established. Therefore the poller must store the current Insights snapshot as `unverified`; the governor and the release reserve verifier must reject it. The five-minute window-end offset is retained only as a query-window choice, never as a completeness guarantee.

## Unblock conditions

1. Cloudflare publishes a documented maximum reporting delay or a completeness watermark, and the poller, governor, and release verifier validate it with regression tests; or
2. every account D1 consumer is brought under a shared hard work budget with explicit authorization to change those workloads.

Until one condition is met, PR #1611 remains blocked and no Worker deployment is permitted.


## 2026-12-30T04:35:00Z UTC — governor must reject legacy complete snapshots without a watermark

An exact-head review of PR #1611 found that the candidate poller and reserve verifier require a provider completeness watermark, but `validateD1AccountUsageSnapshot()` in the Worker governor did not. It checked only `status === 'complete'`, snapshot age, UTC window shape and reconciled counters. A fresh snapshot written by the earlier poller version could therefore still be accepted despite having no completeness watermark.

**Candidate-only correction:** the Worker governor must independently require `completenessStatus === 'verified'`, a parseable `completenessWatermark` at or after `queryWindow.to`, and a watermark no more than 60 seconds in the future relative to validation time. Add regressions for a legacy complete snapshot without watermark, an explicitly unverified snapshot, and a watermark earlier than the query-window end. Do not accept a compatibility fallback for older snapshots.

The poller, Worker governor and release reserve verifier must all agree on the same completeness proof. If Cloudflare does not provide the watermark, the poller snapshot remains unverified and Rusty must fail closed. This does not resolve the separate account-wide consumer-control gap; the candidate remains blocked from merge/deployment until both conditions are addressed.

No production Worker/D1 operation, Cloudflare API call, scheduled workflow dispatch, heartbeat, deployment or public Moltbook action was performed for this correction.


## 2026-12-30T04:42:00Z UTC — source CI exposed stale 11 ms acceptance constants

The first complete source-suite run after the watermark validation changes failed in the existing Cloudflare Free reserve verifier tests. The failures were not a database inventory overrun: the assertion at `tests/scripts/verify-rusty-cloudflare-free-reserve.test.js:921` found the verifier reporting 11 ms where the owner-approved value is 10 ms. The implementation constants `workerCpuAcceptanceLimitMs` and `workerCronCpuP95WorkingLimitMs` had drifted to 11, despite adjacent comments and the established acceptance policy requiring strictly below 10 ms. The same drift allowed samples at exactly 10 ms to pass tests that must fail closed.

**Candidate-only correction:** restored both measured CPU acceptance constants to 10 ms and corrected the diagnostic to say strictly below 10 ms. The configured Cloudflare Free CPU override remains 10 ms; acceptance is not “at or below 10” but strictly less than 10. No threshold was relaxed. Awaiting a complete rerun on the new exact candidate head.

No production Worker, Cloudflare setting, D1 resource, poller schedule, heartbeat or public Moltbook activity was changed.


## 2026-12-30T04:43:00Z UTC — per-step budget is not a hard per-query execution cap

A further source audit compared the governor's pre-step guard with the actual D1 meter. `createD1MeteredWorkflowStep()` invokes `beforeStep` once before the durable callback. Inside the callback, `createMeteredD1Database()` calls the real D1 `.all()`, `.run()`, `.first()`, `.batch()` or `.exec()` operation first and only then records `result.meta.rows_read/rows_written`. The step aggregate is checked before the next durable step, not between individual SQL statements inside the current callback.

Therefore the 30,000/500 initialization bound, 15,000/250 work-unit bound and 9,900/145 finalization bound currently act as admission reservations/after-query detection thresholds, not hard caps on actual D1 consumption by a single SQL statement or callback. One expensive query can exceed the remaining account headroom before the meter can observe the overrun. This is particularly material given the documented historical 1.52–1.61 million rows-read half-hour windows.

**Release blocker:** do not describe the candidate's per-step reservation as hard pre-execution enforcement. Either prove and enforce a conservative maximum for every SQL operation/callback before execution (using audited query shapes, indexes, cardinality/scan bounds and fail-closed unknown handling), or redesign the work so each admitted unit has a genuinely bounded maximum cost. A post-query meter and a pre-callback reservation alone are insufficient. Tests must include one query whose actual scan cost exceeds the remaining reservation and prove it cannot be admitted, without issuing live D1 work.

This is independent of the reporting-watermark and scheduled-poller synchronization blockers. No live D1 query, Cloudflare API call, Worker action, public Moltbook action or production change was performed.


## 2026-12-30T04:46:00Z UTC — exact-head adaptive Cron CPU comparison still used 11 ms

A fresh exact-head fast-feedback run (`52680978464`, job `163034789544`) failed because the adaptive Cron recovery path compared measured CPU against `11_000` microseconds even though the owner-approved acceptance limit and diagnostic require strictly below 10 ms. The current constants were already 10 ms, so the discrepancy was in the comparison itself, not merely stale test expectations. The same run also exposed a stale unit test that still expected the old 11 ms constants.

**Candidate-only correction planned:** change the adaptive Cron comparison to `< 10_000` microseconds and align the stale unit-test assertions with the existing 10 ms constants. Exactly 10,000 microseconds must fail. Re-run affected tests and exact-head CI after the correction. This is a release-safety fix; do not relax the acceptance threshold.

No production Worker, D1 database, Cloudflare setting, scheduled workflow, heartbeat or public Moltbook activity was changed or triggered.


## 2026-12-30T04:47:00Z UTC — strict 10 ms adaptive Cron gate corrected; query-level guard still absent

The candidate code now compares adaptive Cron CPU p95/p99.9 at `< 10_000` microseconds (commit `5cf241dfd4a710c5cc4ab04eb54ff7f739046d07`). Exactly 10 ms is rejected. The stale reserve unit test was aligned to the already-approved 10 ms constants in commit `f06fe1038f14e7782eab8b58240dc642fb99936b`. These are candidate-branch-only changes; fresh CI is required.

A further source inspection confirms the D1 usage meter wraps `.all()`, `.run()`, `.first()`, `.batch()` and `.exec()` by recording `meta.rows_read`/`meta.rows_written` only after the underlying D1 call completes. The durable Workflow guard runs before a callback, not before each individual SQL operation. Therefore the current implementation still cannot enforce a hard per-query or per-batch maximum before execution. The existing per-step reservations remain admission limits, not SQL execution caps.

**Release gate remains blocked:** add a query-level pre-execution policy that refuses unrecognised or over-budget operations before calling D1, and prove every approved query's maximum cost from its SQL/index/cardinality design. Merely passing an estimated cost from caller code is not sufficient unless the SQL itself enforces that bound. Keep post-query metadata as a secondary audit check. No query-level enforcement has been implemented or claimed in this entry.

No production Worker, D1 database, Cloudflare setting, scheduled workflow, heartbeat or public Moltbook activity was changed or triggered.


## 2026-12-30T04:49:00Z UTC — first-pass D1 SQL inventory identifies additional scan-risk shapes

A read-only source inventory was performed against candidate head `2f21440ee76b9838994a62115bb8c054b182ee55` across `src/persistence/d1-heartbeat-repository.js`, `src/research/d1-research-repository.js`, `src/persistence/d1-daily-governor.js`, `src/worker/index.js`, and the metered database wrapper.

The two main repositories expose 88 SQL-bearing call sites in the current source extraction (65 heartbeat repository, 23 research repository). This is a first-pass inventory, not yet a complete transitive inventory of every runtime factory/caller or dynamically assembled SQL statement. The governor itself has four SQL operations; Worker preflight has one direct SELECT. The metered wrapper still records D1 result metadata only after each underlying call.

Specific scan-risk shapes requiring query-plan and schema evidence before they can be admitted:
- `listResearchRecords()` builds a filtered or unfiltered `SELECT payload_json FROM rusty_research_records ... ORDER BY created_at DESC, id DESC LIMIT ?`. The returned rows are capped at 2,000, but this does not establish a maximum number of rows examined or prove the sort is index-backed.
- `listLearningRecords()` selects the latest rows with `ORDER BY observed_at DESC, id DESC LIMIT ?`; output is capped at 2,000, but index support and maximum scan cost are not yet proven.
- Research cleanup uses `DELETE FROM rusty_research_records WHERE (kind=... AND substr(id,1,?)=?) OR (...)`; `substr(id,...)` and the OR shape may require scanning beyond the number of rows deleted. Its maximum cost is not established.
- Several recovery/selection statements use a bounded candidate CTE (up to 2,000) followed by joins and JSON predicates. The CTE bounds candidate count, but each join's index path and any correlated lookup must be verified; a candidate cap alone is not a complete execution-cost proof.
- The public-action, heartbeat history and governor statements include exact-key lookups and conditional updates; these appear more amenable to bounded proof, but must be checked against the actual production schema and indexes rather than assumed safe from their WHERE clauses.

**Next proof work:** map every SQL call site to its actual caller, SQL fingerprint, parameters, production schema/index, and worst-case examined/changed-row bound. Use offline EXPLAIN/query-plan fixtures and high-cardinality synthetic data only. Any statement without a defensible bound remains disallowed. Do not use production D1 to provoke or measure an overrun.

No source code, production Worker, D1 database, Cloudflare setting, scheduled workflow, heartbeat or public Moltbook activity was changed or triggered by this inventory.


## 2026-12-30T04:50:00Z UTC — natural scheduled poller still not evidenced

The latest scheduled-run lookup for main commit `a99696ac4d381ecb3096d4c8bbaa7033aacb1c68` returned only the public-activity watchdog (`52681067482`) and independent Cron wake watchdog (`52680971998`). No `Rusty D1 account usage reconciliation` scheduled run was present in that result. This is evidence that no poller run is visible in the checked commit/event response; it is not proof that no run exists elsewhere in Actions history. Do not manually dispatch it. The first successful corrected natural poller run and a genuinely verified complete account snapshot remain unconfirmed.

The consolidated PR head at this checkpoint is `2a1456ab57a52e5b386791d8f4082a5fda9dc7c6`, still open/draft and unmerged. Its PR description still contains older CPU wording (“strictly below 11 ms”) and must be corrected to the current owner-approved strictly-below-10-ms rule before any release review. The PR's mergeability does not waive the D1 safety gates.


## 2026-12-30T04:52:00Z UTC — exact-head source CI caught stale release-workflow CPU wording

The exact candidate source-CI run `52681790459` completed with failure in `tests/release-workflow-staging.test.mjs`, test “allows repair-forward release when current-version CPU is explicitly pending before the first natural slot”. The test correctly requires the approved strictly-below-10-ms wording and rejects any remaining below-11-ms wording. The release workflow still contained two stale 11 ms strings in its measured-CPU error and success messages; this was a documentation/guard-consistency failure, not a change to the numeric CPU threshold.

**Candidate-only correction:** updated `.github/workflows/deploy-live-release.yml` on the PR branch to say “strict below-10-ms p95 and maximum gates” and “strictly below 10 ms”. No CPU limit was raised, no test was weakened, and no production setting or Worker was changed. Commit: `919fc7fbd0d109c0c5569e8ad271e25a1cd82e20`.

The full source CI and fast feedback must be rerun against the new exact head. The D1 query-level pre-execution enforcement, account-wide completeness proof and natural poller verification remain independent release blockers. No live D1 operation, Cloudflare API call, scheduled dispatch, heartbeat or public Moltbook action was performed.


## 2026-12-30T05:00:00Z UTC — exact candidate checks green; D1 safety blockers unchanged

The corrected candidate head `51a080bd7d71e0a6a4cdb0a281de24646b67db6c` completed all four required exact-head checks successfully:
- Rusty source CI run `52681985116` — success, including full offline test suite, exact-commit acceptance proof, reproducible production build and isolated build dry-runs.
- First-pass writing regression run `52681985111` — success.
- Rusty candidate offline CPU profile run `52681985171` — success.
- Rusty fast PR feedback run `52681985117` — success.

This validates the current candidate source/build/test state only. It does not clear the two D1 governor release blockers: (1) there is no demonstrated per-statement pre-execution maximum-cost enforcement; the current D1 wrapper records `rows_read`/`rows_written` after D1 returns, and the durable-step guard only runs before a callback, and (2) the account-wide Cloudflare Insights endpoint has no documented completeness watermark or maximum reporting delay. The corrected scheduled poller’s first natural successful run also remains unconfirmed. Do not merge or deploy based on green CI alone. No live D1 query, migration, Cloudflare setting change, Worker deployment, synthetic heartbeat, manual poller dispatch or public Moltbook action was performed.


## 2026-12-30T05:07:00Z UTC — exact-head checks green; poller fail-closed sync merged; query-level gate remains

The current consolidated Worker candidate head at this checkpoint, `355a3c5175435f52a6aa83031020469d579a3d93`, completed all four required exact-head checks:
- Rusty source CI `52682159810` — success.
- First-pass writing regression `52682159841` — success.
- Offline CPU profile `52682159811` — success.
- Fast PR feedback `52682159789` — success.

These checks establish offline source/test/build evidence for this exact candidate head; they do not establish production D1 safety.

The default-branch poller synchronization PR #1632 passed its exact-head regression/workflow validation run `52682207753` on `9d665f8da97d86efb942eb1cd1605152acfa4bad` and was squash-merged at `6901107ea04de741e75127130563d303c07b9ae2`. The merge updates only the scheduled poller and its offline tests: it checks out the triggering commit, runs poller tests before Cloudflare access, and marks an Insights snapshot unverified unless a provider completeness watermark covers the requested window. The :10/:40 schedule is unchanged. No manual dispatch or live Cloudflare/D1 operation was performed during review. The next natural scheduled run remains unobserved; do not dispatch manually.

A fresh source review of the candidate repositories confirms the query-level pre-execution guard is still absent. `createMeteredD1Database()` invokes the underlying D1 `.all()`, `.run()`, `.first()`, `.batch()` or `.exec()` first and records row metadata only after completion. The Workflow guard is at durable-callback boundaries, not individual SQL statement boundaries. The current PR therefore cannot guarantee that one statement or batch will stay within the remaining account budget.

The first-pass call-site inventory also confirms that several statements cannot be certified by their returned-row LIMIT alone: dynamic `rows()` ordering in the heartbeat repository; research and learning history ordering; multi-CTE candidate windows with joins and JSON predicates; and research cleanup using `substr(id,...)` with an `OR` branch. A complete transitive inventory and per-query schema/index/cardinality proof have not yet been completed. No query has been experimentally run against production to measure an overrun.

**Decision:** PR #1611 remains open/draft and must not be merged or deployed. The remaining release blockers are (1) defensible pre-execution maximum-cost enforcement for every live SQL operation, and (2) a genuinely complete account-wide usage proof or a separately authorized hard bound for every account D1 consumer. The merged poller correction prevents an echoed query window from being misrepresented as provider completeness; it does not itself create a completeness watermark.


## 2026-12-30T04:56:12Z UTC — exact-head CI complete; schema-history cross-check

The exact current PR #1611 head `f3f56c5b081d8a7600cfb707ae0332030832f0ba` has now completed all four required checks successfully:
- Rusty source CI `52682469338` — success, including the full offline test suite, exact-commit acceptance proof, reproducible production build and isolated build dry-runs.
- First-pass writing regression `52682469463` — success.
- Offline CPU profile `52682469324` — success.
- Fast PR feedback `52682469272` — success.

These are offline checks. They do not exercise production D1 or establish a per-query maximum cost.

Cross-checking the production-release branch's checked-in migrations against PR #1616 found that migrations 0001–0009 are present in the branch, but migration 0010 is not. PR #1616 was merged to `main` at `43050f803f7639f5cb6d918b2866274b2ad2ecdb`; it added `migrations/0010_d1_recovery_path_indexes.sql` and a live-schema/query-plan evidence document. The separate production migration was reported applied and verified in the existing audit history. Its absence from the production-release branch's migration directory means the source migration history is not self-contained, but the live schema is not to be altered or migration 0010 folded into the Worker release workflow (which explicitly rejects migration changes). Keep this as a schema provenance/reproducibility note and ensure future schema checks compare against the verified live index inventory.

The PR #1616 evidence supports five specific hot-path plan conclusions, including the new held-job and pending-submission partial indexes. It does not establish maximum examined-row bounds for every SQL call site in the heartbeat and research repositories. Generic research/learning history listings, candidate CTEs, JSON-filtered joins, and prefix cleanup still need exact query-plan and cardinality proof. The runtime meter still sees row metadata only after D1 has executed the statement.

A fresh Actions lookup for scheduled runs associated with poller merge commit `6901107ea04de741e75127130563d303c07b9ae2` returned no natural scheduled run. No manual dispatch was made.

**Decision unchanged:** all candidate CI is green, but PR #1611 remains draft/open and must not be merged or deployed. Query-level pre-execution enforcement and account-wide completeness remain unsatisfied. No live D1 call, production deployment, synthetic heartbeat, or public Moltbook action was performed during this checkpoint.


## 2026-12-30T04:56:56Z UTC — concrete research index gaps found

A caller-to-schema cross-check narrowed two additional query-cost risks:

1. `listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 100 })` is used by the research cycle. The SQL filters on both `kind` and `lane`, then orders by `created_at DESC, id DESC`. Migration 0007 supplies `idx_rusty_research_kind_created_id(kind, created_at DESC, id DESC)`, which preserves order for the kind but leaves `lane` as a residual predicate. If many records of that kind belong to other lanes, the engine may examine substantially more than 100 index entries before finding 100 matches. The older lane index is only `(lane, created_at DESC)` and does not provide the combined kind+lane range plus stable ID ordering. A dedicated `(kind, lane, created_at DESC, id DESC)` index is a candidate remedy, subject to storage/write-cost review and offline query-plan proof.

2. `listLearningRecords({ limit })` orders by `observed_at DESC, id DESC` with a 2,000-row result cap. Migration 0001 creates only `idx_rusty_learning_observed(observed_at DESC)`; it does not explicitly include the ID tie-breaker. The planner may need a temporary sort for equal timestamps, and the LIMIT alone is not a complete scan bound. A composite `(observed_at DESC, id DESC)` index is a candidate remedy, subject to offline plan proof and schema-cost review.

These are specific missing/insufficient index shapes in the checked-in schema, not proof that either query currently consumes a large number of rows. No production EXPLAIN or D1 query was run in this checkpoint. Do not apply a migration or add schema changes to the Worker release PR. The candidate remains blocked until the query plans and upper bounds are demonstrated and any required schema operation is separately reviewed.

The full offline test suite and offline CPU profile were still running on the latest audit-only candidate head at the time of this entry; writing regression had passed. No production or public activity was performed.


## Owner allocation clarification — 2026-12-30T12:43:03Z UTC

The owner has clarified that the full Cloudflare account allocation is available to Rusty; do not reserve a separate allowance for any other user, project or workload. Continue measuring every database and D1-bound Worker in the account in the actual account-wide consumption total, and do not modify the separate Barry Onions project. This supersedes any interpretation of the earlier inventory as requiring a reserved quota for those other workloads. It does **not** waive the account-wide measurement requirement or create a provider completeness guarantee: the Insights API still exposes no documented maximum reporting delay or completeness watermark. The governor must continue to reject snapshots marked unverified; the missing provider completeness proof remains a release blocker.
