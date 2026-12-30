# D1 governor implementation gate review — 2026-12-30

**Recorded:** 2026-12-30T01:26:00Z  
**Scope:** Offline review of the account-wide governor prototype from closed draft PR #1612 against the account inventory, current Worker/Workflow entry points, and the Phase 2 design.  
**Production changes:** None. No D1 SQL, schema changes, Worker setting changes, deployment, synthetic heartbeat, Workflow trigger, or Moltbook action was performed.

## Decision

The prototype is useful as a calculation/ledger sketch, but it is **not safe to merge or deploy as a production governor**. Keep the single consolidated candidate PR #1611 open as a draft. Do not transplant the prototype wholesale until the blockers below are resolved and covered by offline tests.

## Confirmed gaps

### 1. Reservation is not enforcement

The prototype calculates and records a per-heartbeat reservation, but it does not connect that reservation to the live scheduled-handler or durable Workflow execution path. The existing Worker meter records rows after each D1 statement. The prototype's settlement compares actual usage with the reservation only after the work has completed.

That means an unusually expensive statement or heartbeat can exceed its reservation before the governor detects the overrun. Marking the day overdrawn after the work does not prevent the work from consuming the 25% account headroom. A 75% working ceiling is therefore not a proven hard safety boundary.

**Required:** demonstrate a pre-execution bound for each D1 operation or prove a conservative maximum per heartbeat from the actual SQL/query plans and enforce it before work. Post-hoc settlement alone is insufficient.

### 2. Insights has no documented completeness watermark

The database-level Insights endpoint is the billing-aligned account usage source. Query-level Insights are sampled diagnostic estimates and must not be mixed into the daily account balance. The account audit records the distinction and the 29 December database-level total above the published Free read allowance.

The reporting delay is described as a few minutes, but Cloudflare does not publish a guaranteed maximum delay. A 25-minute freshness check only proves that a response was recently retrieved; it does not prove that the response includes every recent batch.

**Required:** explicitly bound the maximum unreported tail using provider evidence or a separate conservative maximum-work bound. Do not describe the 25% reserve as mathematically sufficient until that proof exists.

### 3. Cross-midnight settlement is not atomic

The prototype updates the current-day ledger and next-day carryover in two separate compare-and-swap writes. If the current-day update succeeds and the next-day update conflicts, a retry sees the current-day reservation already settled and returns early. It can therefore leave the next-day carryover pending indefinitely.

This failure is conservative (it can hold next-day capacity) but it breaks idempotent recovery and can create a permanent avoidable hold.

**Required:** use an atomic D1 batch/transaction where supported, or make carryover reconciliation independently idempotent so a retry always completes both sides.

### 4. Reconciliation job and credentials are not yet validated

The proposed 15-minute GitHub Actions poller needs an account-wide D1 Insights read credential and a D1 query credential. The required GitHub secret names and permissions have not been verified. The poller also writes one aggregate snapshot to Rusty's existing production database; it is not a read-only job end-to-end.

**Required:** verify secret names/permissions without exposing values, verify the provider response schema and result-window semantics with a controlled read-only test, and account for the poller's D1 reads/writes in the same working ceiling before enabling its schedule.

### 5. Inventory and account-wide accounting must stay distinct

The account inventory identifies 10 databases and 30 Worker scripts. The live Worker meter only observes the Rusty production database. Account-wide Insights must continue to include every database and all activity, including non-Rusty workloads. Do not query or modify Barry Onions or AI Commercial Factory databases directly.

**Required:** retain the complete inventory assertion and account-wide aggregation tests. Treat an absent database in a usage window as zero reported activity for that window, not as proof that it can never consume resources.

## Integration acceptance tests still required

- Reservation occurs before any normal heartbeat D1 work, and both profiles use the same atomic account-wide ledger.
- A/B concurrent reservation attempts cannot over-allocate a shared remaining balance.
- Every D1 statement is bounded before execution or backed by a tested maximum-cost classification; post-hoc overrun detection is not accepted as prevention.
- Durable Workflow replay neither duplicates reservations nor double-counts usage.
- Unknown D1 metadata, missing snapshots, stale snapshots, regressed snapshots, failed reconciliation and partial settlement all fail closed without retrying public Moltbook actions.
- Settlement is idempotent across Workflow retries and process interruption.
- The :45 UTC slot crossing midnight is accounted against both days and its carryover is always recoverable.
- Governor and poller D1 overhead is included in the budget and verified against actual D1 statement metadata.
- No extra Cloudflare API request is added to a natural heartbeat.
- No new D1 database or production schema migration is introduced unless a separate schema review proves one necessary.
- Offline tests, full source CI, writing regression, offline CPU profile, and guarded release verification all pass before deployment.

## Current status

- The account inventory and evidence remain in consolidated draft PR #1611.
- The prototype in PR #1612 was closed unmerged to avoid a second competing candidate.
- Production Worker and D1 schema remain unchanged.
- The D1 governor is still outstanding and must not be described as deployed or complete.

## Audit update — 2026-12-30T01:27:13Z

- **Observation:** full source CI on exact candidate commit `ab100a30f99cf3d6e6b0a9b7b5d054e7db902bd0` completed with 2,625 passing tests and one failing test.
- **Failure:** `tests/unit/d1-free-reserve.test.js` intended to prove that an absent required Rusty database is rejected, but its fixture reduced the reported account database count along with the returned rows. The evaluator correctly stopped earlier at the incomplete-inventory guard, so the test did not reach the intended required-ID guard.
- **Decision:** correct only the test fixture by preserving the complete six-row account inventory and replacing the omitted Rusty database with a different database ID. Do not weaken or reorder production validation.
- **Safety:** no production calls, D1 writes, schema changes, Worker changes, Workflow triggers, synthetic heartbeats, or Moltbook actions.

## 2026-12-30T01:29:00Z UTC — observed single-slot spike bound

A narrow database-level Insights follow-up split 2026-12-29 into 30-minute windows. Four consecutive windows (01:30–03:30 UTC) each recorded 1.52–1.61 million rows read. Each one exceeded the entire 1.25-million-row protected headroom. Therefore the concern in blocker 1 is not theoretical: a single natural heartbeat window previously consumed more than the full safety buffer.

The first two substantive post-release windows on 2026-12-30 recorded 43,319 and 51,347 rows read respectively (the latter was still in progress at the observation time), and the old broad recovery query was absent from the current top-query sample. This supports the deployed query fix but is not yet a tested maximum-cost bound. Do not use the recent lower values as a hard cap without proving the current SQL paths cannot regress or scan substantially more data.

**Updated decision:** the governor needs a pre-execution bound on the current SQL/work-unit paths, or a safe way to split/defer work before a single heartbeat can cross its reservation. A daily ledger that only detects the overrun after a workflow finishes is not sufficient.


The four windows total 6,211,187 rows read, approximately 97.2% of the 6,389,923 full-day total. The sampled query-insights result restricted to 01:30–03:30 UTC shows the old broad `action_owners` CTE ran 32 times with an estimated 12,018,040 rows read. The sampled query figure is not billable usage, but it aligns in time and query fingerprint with the database-level spike. The deployed source now uses the bounded owner-first recovery query, and that old fingerprint is absent from the post-release sample.


## 2026-12-30T01:31:00Z UTC — provider limits and pre-execution enforcement review

### Exact candidate validation

The consolidated PR head `2ad43786899354bc2cf45aa9e31b80df7fe6c99a` passed all four GitHub Actions checks:

- Rusty source CI — run `52655080131`: success.
- Rusty fast PR feedback — run `52655080170`: success.
- First-pass writing regression — run `52655080233`: success.
- Offline CPU profile — run `52655080483`: success.

This head includes the corrected inventory fixture and the evidence addenda. These are repository/offline checks only; they do not validate a live heartbeat or a deployed governor.

### Provider capability check

Reviewed Cloudflare's current D1 pricing and limits documentation on 2026-12-30:

- D1 `meta.rows_read` reports rows read/scanned by the completed query. A query can return few rows while scanning many rows, especially when filtering on unindexed fields.
- The documented query constraints include a 30-second maximum SQL duration and a 50 MB maximum query result. The Free-plan per-invocation query-count limit is a separate control; it does not cap rows scanned by an individual SQL statement.
- The documented table row count is unlimited (subject to storage limits). The reviewed documentation does not specify a per-query maximum rows-read budget or a mechanism to interrupt a query after it crosses a caller-selected rows-read threshold.
- D1 exposes actual `rows_read` metadata after execution. The existing Rusty meter therefore observes cost after the statement has run, not before or during it.

Sources:
- https://developers.cloudflare.com/d1/platform/pricing/ — row-read definition, metadata and index effect.
- https://developers.cloudflare.com/d1/platform/limits/ — SQL duration, result size, query-count and table-size limits.

### Decision: no provider-enforced per-query read budget is available in the documented interface

Do not implement a fictional D1 per-statement row-read cap. A query timeout, Worker CPU limit, result LIMIT, or per-invocation query-count limit is not equivalent to a rows-read ceiling.

The only defensible pre-execution protection currently available to Rusty is to admit only operations whose *maximum possible scan work* is bounded by source/query structure and a tested maximum input set. Where that cannot be proved, the operation must be deferred or disabled before it executes. A small result LIMIT alone is not evidence of a small scan.

### Consequences for the five residual scans

1. **Visible-comment history:** can be redesigned as a bounded keyset walk. Each page must select at most a fixed number of comment-intent keys in creation order, then resolve outcomes for only those keys. The walk stops after ten qualifying visible comments or a fixed page/row budget; if the budget is exhausted, it persists the cursor and defers history completion. A single SQL statement must not join/filter an unbounded intent range before LIMIT.
2. **72-hour discussion candidates:** current global dynamic ranking and community-history reordering prevent a safe early LIMIT. A bounded page walk cannot claim to return the global best candidate until the whole eligible range is considered. This needs either a persisted/indexed eligibility-and-rank projection with explicit update semantics, or a consciously changed bounded-selection policy with differential tests and an owner-approved product decision. Until then, do not call this scan bounded.
3. **Held-job recovery:** split into fixed-size keyset pages by state/priority/age, with a hard per-heartbeat page and row budget. Any remaining backlog must stay recoverable for later heartbeats. Prove ordering, ownership and no starvation under adversarial backlog before wiring it.
4. **Pending public-action submissions:** use bounded pages over a stable indexed key and persist a cursor. Never truncate away a started or uncertain public submission; the public-action safety/reconciliation lane must remain independently protected and fail closed if its full state cannot be resolved.
5. **Pending usage-reservation recovery:** add no index or cap yet. First design an idempotent exact-key recovery record keyed by reservation ID, so normal recovery is point lookup rather than a cross-day job/bucket scan. Any schema or index change needs its own migration review and write/storage-cost evidence.

The page sizes, maximum pages per heartbeat, and worst-case joined-row cost are not selected yet. They must be derived from exact SQL and local EXPLAIN/differential tests, then summed across *all* D1 statements in a heartbeat. They must also include the reservation ledger's own reads/writes. No numeric per-query maximum is asserted by this note.

### Reporting-tail and governor implications

The Insights reporting tail remains unbounded by published provider documentation. Therefore a recent snapshot cannot safely be treated as a complete real-time balance. Static per-heartbeat operation bounds can cap the maximum possible unreported tail only if all D1 work in the account is either instrumented or conservatively bounded. Direct authenticated API use and other account Workers remain outside Rusty's Worker meter; account-wide Insights reconciliation is still required.

A safe design must combine:
- an account-wide reconciled starting total;
- a conservative bound for all Rusty work since the last confirmed complete window;
- atomic reservation before each scheduled heartbeat/Workflow segment;
- strict per-segment query/page budgets;
- durable idempotent settlement and replay handling;
- UTC rollover/carryover recovery; and
- fail-closed behaviour whenever any component is unknown.

If a complete bound cannot be established, the governor must withhold new D1 work rather than promise that the Free allowance is protected. It must not retry public Moltbook actions as a response to a resource hold.

### Next implementation order

1. Build an offline query-cost inventory from the exact production SQL callsites, listing for each statement its index range, maximum input rows, joins per input, page limit, and worst-case rows-read proxy.
2. Prototype the bounded keyset walkers for visible-comment history, held-job recovery and pending public-action submission markers in isolated offline tests. Preserve public-action identity and uncertainty semantics.
3. Redesign dynamic candidate selection separately; do not smuggle a semantic change into a performance patch.
4. Replace pending usage-reservation range recovery with a stable reservation-ID point lookup only after the existing ledger model is specified.
5. Derive per-heartbeat aggregate read/write budgets and prove the worst-case sum is below the working ceiling with enough room for reporting tail and governor overhead.
6. Only then consider wiring reservations into the scheduled handler and durable Workflow. No production schema migration, live poller, Worker deployment or manual Workflow run is part of this phase.

### Safety

No Cloudflare API, D1 query, D1 write, production migration, Worker setting change, deployment, synthetic heartbeat, manual Workflow trigger, or public Moltbook action was performed for this review.


## 2026-12-30T01:38:00Z UTC — exact held-job recovery query inspection

Inspected the deployed-base source at `b5e0248095ff46fc4933b48b5b759b023c206d50`, specifically `src/persistence/d1-heartbeat-repository.js`.

- `listOpenJobs(limit)` does not simply fetch a bounded page of jobs and then inspect them. Its SQL filters job state and held-job reason/kind, uses correlated `EXISTS` / `NOT EXISTS` checks over action intents and action outcomes, and then applies a multi-part priority/reconciliation/age ordering before `LIMIT`.
- `listRecoverableHeldJobs(limit, at)` similarly filters held jobs by JSON fields and due timestamps, then checks action-intent, action-submission and action-outcome relationships before limiting the result.
- The public-action reconciliation rules are deliberately conservative: started/accepted/unknown submissions and uncertain outcomes must not be skipped merely because a page is full or a cursor advances.

**Decision:** do not add a cursor or LIMIT to either existing SQL statement and call it safe. That could still scan a large relationship range before the limit, or change which job is selected first. A viable prototype must separate (a) bounded ordered candidate-key pages over stable job columns from (b) bounded, exact-key relationship checks for only those candidate IDs. It must also prove that the two-stage algorithm preserves the current selection order and that a cursor cannot strand an uncertain public action.

**Open proof obligations before implementation:**
1. Establish which deployed schema indexes support the candidate-key order and the exact-key relationship lookups.
2. Define a stable scan high-watermark and cursor tuple matching the current priority, effective schedule time and record ID order.
3. Prove how queued/deferred jobs and held reconciliation jobs are merged without allowing a large held backlog to starve fresh work or vice versa.
4. Prove uncertain/started public submissions are independently discoverable even when ordinary candidate-page budgets are exhausted.
5. Derive a finite maximum number of base rows and relationship rows read per page from local fixtures and query plans; do not infer this from result count alone.

**Check status:** GitHub fast PR feedback run `52655329453` completed successfully (job `162950265872`, all listed steps successful). The current PR metadata now reports head `c103a3c2da763e0d569d641375ff283ac576e9bd`; the completed run above was for the preceding checked revision, so it is not evidence that this newer head has passed every check. Re-check all required checks against the exact current head before changing PR state.

**Safety:** source inspection and repository documentation only. No Cloudflare calls, D1 reads/writes, migrations, production changes, synthetic heartbeats, manual Workflow triggers, or public Moltbook actions.


## 2026-12-30T01:42:00Z UTC — review of new governor module before integration

Inspected `src/persistence/d1-daily-governor.js`, its new persistence tests and the proposed pre-execution plan at candidate head `79be0835b15e6ba418d42add6bd0f42b2a451690`. This module is candidate-only and is not wired into the scheduled handler or Workflow.

### Defect found

The settlement input date validation uses a doubly escaped digit pattern in a regular-expression literal (`/^\\\\d{4}-\\\\d{2}-\\\\d{2}$/u` in the file text). That pattern matches a literal backslash-plus-`d`, not a four-digit year, so a normal valid `YYYY-MM-DD` reservation day is rejected before settlement. The new cross-midnight settlement tests should expose this as soon as the latest source CI executes.

**Decision:** correct this validation expression and keep a regression test that settles a valid natural :45 reservation. Do not weaken date validation.

### Additional integration blockers confirmed

1. The module's 25-minute snapshot age check is a freshness filter, not a bound on Cloudflare's unreported Insights tail. The provider has no documented maximum delay; a recent snapshot can still omit recent usage. This cannot be treated as an account-wide safety guarantee.
2. `settleHeartbeat` detects reservation overruns only after a Workflow has performed its D1 work. The module does not itself provide the proposed per-step pre-execution guard or a proven maximum scan cost. It is not yet an enforcement governor.
3. The proposed 1.75m heartbeat / 2.5m single-step values are historical-observation-based provisional figures, not hard source-derived maxima. The reviewed production paths still contain unbounded qualifying-history and dynamic candidate scans. Do not enable these values as guarantees.
4. The :45 cross-midnight settlement currently assigns the whole Workflow usage snapshot to the scheduled day and also carries the whole measured amount into the next day when settlement occurs after midnight. This is conservative double-counting, not a measured split of work by UTC day. Before production use, either meter and settle each durable segment against the day on which its D1 statements ran, or explicitly accept and test a conservative whole-reservation carryover policy without claiming exact daily attribution.
5. The reservation replay path returns `status: 'reserved'` for an existing settled reservation. Before integration, distinguish an active continuation from a duplicate/replayed completed heartbeat so a settled natural slot cannot be admitted to execute again.

### Safety decision

Keep the new module isolated and draft-only. Fix the deterministic date-validation defect and run the complete offline test suite on the exact resulting head. Do not connect it to the Worker/Workflow, add the 15-minute poller, make Cloudflare calls, run D1 writes, migrate schema, deploy, or trigger live work until the reporting-tail and pre-execution maximum-cost proofs are closed.

No production resource, schema, Worker, Workflow, schedule, secret or public Moltbook state was changed for this review.


## 2026-12-30T01:46:00Z UTC — candidate maximum-reservation constants reviewed

The settlement date-validation defect was corrected in commit `0a490cee152fd029ec4b01312eb289d3d01e01bc`; the source now uses a normal four-digit-year regex. This is a candidate-source correction only and still requires exact-head CI.

A subsequent candidate change replaces equal-per-slot reservation with a fixed `maxHeartbeatRowsRead=1,750,000` and `maxHeartbeatRowsWritten=20,000`, and declares `maxSingleStepRowsRead=2,400,000`, `maxSingleStepRowsWritten=30,000`, plus finalization reserves.

**Review finding:** these constants do not yet establish pre-execution safety:
- The 1.75m heartbeat read ceiling is derived from a historical observed 1.61m half-hour window plus margin, not a maximum proven from current source/query structure.
- The declared 2.4m single-step ceiling is greater than the 1.75m whole-heartbeat reservation. Unless the step budget is strictly subdivided and the heartbeat cap is raised or the single-step cap reduced, one permitted step could exceed the whole-heartbeat reservation.
- The inspected module still exports only `reserveHeartbeat` and `settleHeartbeat`; it has no step-admission method that checks a maximum before the step callback executes. Declaring a constant does not enforce it.
- The provider reporting-tail gap remains unchanged: 25-minute freshness is not a maximum ingestion delay, and no complete account-consumer maximum rate is established.

**Decision:** retain these values as provisional test parameters only. Do not present them as proven maximum-cost guarantees or wire them into production until every step has a source-derived bound, the per-step and per-heartbeat budgets are mathematically consistent, and the reporting-tail proof is closed.

**Safety:** no production calls, writes, migrations, deployments, Workflow triggers, synthetic heartbeats or public Moltbook actions.


## 2026-12-30T01:50:00Z UTC — reservation constants changed again; consistency still fails

The latest candidate source changed `maxHeartbeatRowsRead` from 1,750,000 to 2,000,000. The other declared maxima remain 2,400,000 rows read and 30,000 rows written per step, while the whole-heartbeat reservation remains 2,000,000 reads and 20,000 writes.

The same dimensional inconsistency therefore remains for both counters: the proposed single-step maximum is greater than the whole-heartbeat reservation. A single allowed step could exceed the reservation before settlement. The constants must satisfy, at minimum, each step's maximum plus all other permitted work and finalization reserves being no greater than the whole-heartbeat maximum; this must be proven for every step sequence, not merely asserted in tests.

The current PR source CI attempts for the rapidly changing candidate were cancelled by later commits before the full offline suite completed. First-pass writing has passed on the latest observed run; offline CPU profiling is still in progress. Do not describe the latest full source suite as passed until a non-cancelled run completes on an exact stable head.

**Decision:** no additional numeric adjustment is accepted on historical observations alone. Keep the module isolated; establish a source-derived upper bound and one internally consistent budget model before integration.


## 2026-12-30T01:52:00Z UTC — runtime integration and current-head verification

Reviewed candidate head `b30773c22ef03606da9f097d54047d454729a01f` and compared the candidate runtime entrypoints with deployed base `b5e0248095ff46fc4933b48b5b759b023c206d50`.

### Findings

1. `src/worker/d1-metered-workflow-step.js` now accepts a `beforeStep` callback and its isolated tests prove the callback is invoked before a new durable step's business callback, and not on stored replay. This is a useful helper-level capability.
2. The actual scheduled and research Workflow entrypoints do not import or construct this wrapper. `src/worker/scheduled-handler.js` continues to invoke `runtime.runScheduledStep` directly, and `src/worker/research-workflow-entrypoint.js` continues to call `step.do` directly. The guard is therefore not on the live execution path.
3. `src/persistence/d1-daily-governor.js` still exports only `reserveHeartbeat` and `settleHeartbeat`; it does not provide a connected step-admission and per-step settlement interface.
4. The current constants remain internally inconsistent: `maxSingleStepRowsRead=2,400,000` exceeds `maxHeartbeatRowsRead=2,000,000`; `maxSingleStepRowsWritten=30,000` exceeds `maxHeartbeatRowsWritten=20,000`. A permitted step can exceed its entire heartbeat reservation.
5. The 25-minute snapshot age condition still proves only retrieval freshness. Cloudflare has not documented a maximum Insights reporting delay, so it cannot bound unreported account usage.
6. The PR head has advanced to `b30773c22ef03606da9f097d54047d454729a01f`. GitHub currently reports zero check-runs for this exact commit and `mergeable=false`; no current-head full CI pass is available. Do not infer success from checks on earlier commits.

### Decision

Keep PR #1611 draft-only and unmerged. Next implementation work must connect admission at the actual scheduled Workflow creation boundary and to every durable Workflow step that can issue D1 work; preserve replay and public-action one-shot semantics; settle step usage idempotently; and prove all step maxima and finalization reserves fit within the heartbeat and daily budgets. The account-wide reporting-tail gap remains a separate hard blocker: do not claim a mathematical hard-limit guarantee until it is bounded or a fail-closed policy can safely cover it.

No production D1 calls or writes, migration, Cloudflare configuration changes, deployment, manual Workflow trigger, synthetic heartbeat, or public Moltbook action was performed during this review.


## 2026-12-30T02:02:00Z UTC — research-instance guard reviewed against real scheduled launch path

Reviewed exact candidate head `dc73d22b30bff2dc1e467cfa22ec7e8d3000e121`, including `src/worker/research-workflow-instance.js`, `src/worker/scheduled-handler.js`, `src/worker/index.js`, `src/worker/research-workflow-entrypoint.js`, `src/worker/d1-metered-workflow-step.js`, and `src/persistence/d1-daily-governor.js`.

### Progress in commit `dc73d22b`

The research Workflow instance now:
- validates an optional preflight reservation in the Workflow payload;
- checks a classified step budget before a newly executed durable step callback;
- wraps durable steps to carry D1 usage across replay; and
- attempts idempotent settlement on success and failure.

This is candidate-only implementation progress. The guard is only active when a reservation is actually supplied. If no reservation is supplied, the instance creates no `beforeStep` guard and settlement is a no-op. The environment flag `RUSTY_D1_DAILY_GOVERNOR_REQUIRED` can reject a missing reservation, but this code does not itself turn that flag on.

### Live-path integration remains absent

The exact scheduled launch path still does the following:
1. `src/worker/index.js` constructs `createScheduledHandler` with `readOperationModePreflight`.
2. `readOperationModePreflight` reads the existing operation-mode record and meters that preflight query.
3. `src/worker/scheduled-handler.js` passes only `preflightD1Usage` into `createScheduledWorkflowPayload`.
4. The Workflow payload does not include `preflightD1Reservation`.
5. No call to `createD1DailyGovernor(...).reserveHeartbeat(...)` exists in the scheduled preflight/launch path inspected here.

The research instance therefore receives no reservation from the natural scheduled launch. Unless an external environment flag is enabled, it proceeds with the optional guard disabled and reports governor status as not required. If the flag is enabled, the scheduled launch is rejected for missing reservation. Neither state is an operational governor.

The governor also requires an account-wide snapshot record (`d1_account_usage_snapshot/latest`) before reservation can succeed. The reviewed scheduled path does not create or refresh that snapshot. The poller/snapshot producer and its credentials, permissions, scheduling and D1 cost remain unverified and are not enabled.

### Decision

Keep PR #1611 draft-only and do not merge or deploy this change. Do not set `RUSTY_D1_DAILY_GOVERNOR_REQUIRED` or wire the guard as if it were active.

Before further integration, provide a verified, resource-safe snapshot production/reconciliation design, then connect reservation acquisition to the natural scheduled preflight before Workflow creation. The reservation must be included in the payload, and missing/stale/unknown snapshot state must stop new D1 work before the Workflow starts. Preserve duplicate-slot idempotency and ensure reservation settlement/recovery is independently idempotent. Only after that should the per-step guard be tested against every actual durable step class and a proven maximum-cost budget.

### Exact-head checks observed

At the time of this review, the four checks for `dc73d22b30bff2dc1e467cfa22ec7e8d3000e121` were:
- First-pass writing regression — success.
- Rusty source CI — in progress.
- Rusty fast PR feedback — in progress.
- Offline CPU profile — in progress.

Recheck the exact final head after any further commit. A later audit-only commit will legitimately invalidate these checks and require a fresh run.

### Safety

No Cloudflare API or D1 calls, D1 writes, production migrations, Worker setting changes, deployment, manual Workflow trigger, synthetic heartbeat, or public Moltbook action was performed for this review.


## 2026-12-30T02:05:00Z UTC — candidate CI failures triaged before test correction

Inspected logs from the checks run against code commit `dc73d22b30bff2dc1e467cfa22ec7e8d3000e121`.

### Confirmed test defects

1. `tests/persistence/d1-daily-governor.test.js` calls `evaluateD1StepBudget` but does not import it. The source module exports the function; this is a test import defect.
2. The D1 governor tests construct heartbeat IDs with a 14-digit timestamp suffix (for example `rusty-online-20261230001500`). The production scheduler constructs the canonical ID from `toISOString()`, retaining the three millisecond digits after removing punctuation (for example `rusty-online-20261230001500000`). The test IDs therefore fail the governor's exact ID check and cause reservation/concurrency tests to fail before exercising their intended assertions.
3. `tests/worker/research-workflow-instance.test.js` expects nine executed steps in the unclassified-inbox case. The candidate now adds a separate durable governor-settlement step, and the returned count includes it; the observed value is ten. The expectation needs updating only if the test's durable-step trace confirms the extra settlement step is actually invoked once.

### CI status

- First-pass writing regression passed.
- Offline CPU profile failed because of the executed-step count mismatch.
- Full source CI and fast feedback were cancelled after the candidate branch advanced; the full source log had already exposed the D1 test import and ID fixture defects above.
- The audit-only commit `80a4f72931f9db8bdb9ae4db7b25cbcf1865b7ae` changed only this evidence document. It did not change executable source or tests. GitHub did not create new checks for that documentation-only commit.

### Planned correction

Correct only the test import and canonical heartbeat-ID fixtures, then update the executed-step assertion after confirming the new settlement step appears in the fake durable-step trace. Do not alter production logic merely to satisfy these assertions. Re-run the affected tests and full offline CI on the resulting source commit. This does not resolve the separate missing scheduled reservation/snapshot integration gate.

No production calls, writes, migration, configuration change, deployment, Workflow trigger, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-30T02:10:00Z UTC — test-only corrections and conditional settlement step count

Applied two candidate corrections after reviewing the failed check logs:

1. Added the missing `evaluateD1StepBudget` import to `tests/persistence/d1-daily-governor.test.js`.
2. Corrected the D1 governor test heartbeat IDs to use the same millisecond-preserving canonical ID format as `createScheduledWorkflowPayload` (the three trailing millisecond digits are part of the ID).
3. Corrected the returned executed-step count in `src/worker/research-workflow-instance.js`: count the existing finalization step, and add one more only when a D1 reservation exists and the durable governor-settlement step actually runs. The prior unconditional `+2` overstated steps for legacy/no-reservation executions and caused the offline CPU regression.

The source/test corrections are candidate-only and have not yet passed a fresh test run. They do not make reservation acquisition or account snapshot production available on the scheduled launch path. PR #1611 remains draft-only and must not be merged or deployed.

Next: run the targeted governor and research Workflow tests, then the complete offline CI and CPU profile on the exact final source head. Preserve the unresolved account-snapshot, reservation-launch, per-step maximum-cost, delayed-reporting-tail and cross-midnight recovery gates.

No production calls, writes, migrations, configuration changes, deployment, Workflow trigger, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-30T02:12:00Z UTC — scheduled snapshot reconciler activation and resource review

Inspected `.github/workflows/rusty-d1-account-usage-reconciliation.yml` and `scripts/reconcile-rusty-d1-account-usage.mjs` at the current candidate head.

### What the candidate workflow would do after merge

- It has a GitHub Actions schedule at minutes 05, 20, 35 and 50 of every hour: 96 scheduled runs per UTC day.
- Each run requires three repository secrets: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and `CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN`.
- Each run reads account-wide D1 Insights, reads the existing snapshot row through the D1 API, then upserts the new snapshot into Rusty's primary D1 database.
- This is not a fully read-only workflow: the account-usage observation is read-only, but the snapshot persistence is a production D1 write.
- The script reserves 100 D1 rows read and 5 rows written per poller call in its accounting model. It checks the write query's returned metadata after the write, but the actual per-run cost and credentials/permissions have not been verified.
- The workflow is a candidate file and has not been merged or run. No credentials were inspected or tested.

### Decision

Do not merge/activate this scheduled poller until the three required secrets and their minimum permissions are confirmed by an approved, non-production validation path, the exact D1 read/write cost is established, and the provider reporting-tail limitation is addressed in the governor's admission policy. Do not trigger its manual workflow or make a live Cloudflare request as part of this review.

The 15-minute poller is a separate account-level workload (96 runs/day), not a per-heartbeat request. Its API and D1 costs must be included in the account-wide daily budget. A recent poll timestamp still does not prove that Cloudflare Insights has finished reporting all usage for that window.

No Cloudflare API/D1 request, snapshot write, production migration, Worker setting change, deployment, GitHub Actions manual dispatch, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-30T02:14:00Z UTC — scheduled-handler regression exposed by offline CPU profile

Reviewed the failed offline CPU profile logs for source commit `03307d28c7c3f68573a8d2eb7c96b9320b8cb536`. Ten scheduled-handler tests failed with `ReferenceError: early is not defined` at `src/worker/scheduled-handler.js:854`.

### Cause

The candidate declares `let early` inside the `if (preflight)` block, then reads `early?.d1Reservation` outside that block when starting the Workflow. The variable is out of scope. This breaks Workflow-required scheduled launches regardless of whether a preflight function exists. The production default path is affected too.

The launch code also passes a `preflightD1Reservation` property to `startScheduledWorkflow`, but the currently inspected function/payload builder does not yet accept and serialize that property. Even after fixing scope, no reservation is acquired by the current preflight, so this is not a functioning governor integration.

### Decision and correction

Fix the lexical-scope regression by declaring a nullable reservation variable in the enclosing scheduled-handler scope and assigning it only from a successful preflight result. Keep it null when no preflight reservation exists. Do not fabricate a reservation or weaken fail-closed checks. This narrow fix restores the scheduled path's ability to reach its existing Workflow launch code but does not close the missing reservation acquisition/snapshot producer gate.

The CPU profile's ten failing scheduled-handler cases are a candidate regression and must be rerun. Source CI and fast feedback were cancelled before completion; the writing regression passed. The exact code commit and test result must be rechecked after correction.

No Cloudflare calls, D1 reads/writes, production migration, Worker setting change, deployment, GitHub Actions manual dispatch, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-30T02:16:00Z UTC — scheduled-handler scope correction confirmed

After the prior failure triage, candidate commit `887a6e3db864bcb4af3c77784fa7631e4b9b28b3` moved `let early = null` into the enclosing scheduled-handler scope. This addresses the `ReferenceError: early is not defined` found in the offline CPU profile logs.

The correction is source-only and candidate-only. The fresh first-pass writing, fast PR feedback, full source CI and offline CPU profile runs associated with code commit `887a6e3db864bcb4af3c77784fa7631e4b9b28b3` were queued/pending at the time of this entry. Do not call the regression fixed in tested terms until the scheduled-handler tests and complete checks pass.

The reservation is still not acquired by the production preflight and is not carried in the Workflow payload by the currently inspected payload builder. The account snapshot producer and reporting-tail bound remain unproven. No deployment or live resource use is authorised by this candidate-only correction.


## 2026-12-30T02:18:00Z UTC — payload plumbing rechecked; offline CPU profile passes

### Correction to the 02:14 entry

A fresh inspection of the candidate source at `887a6e3db864bcb4af3c77784fa7631e4b9b28b3` confirms that:
- `createScheduledWorkflowPayload` accepts an optional `preflightD1Reservation` and serializes it when supplied;
- `startScheduledWorkflow` accepts and forwards that property; and
- the scheduled handler reads `early?.d1Reservation` for the Workflow launch.

The earlier statement that the payload builder did not accept/serialize the property was incorrect. The actual remaining gap is upstream: the production-default `readOperationModePreflight` does not call `reserveHeartbeat` and does not return a `d1Reservation`. Therefore the payload plumbing is present, but no real reservation is acquired or passed on the natural production launch path.

### Current check results for code commit `887a6e3db864bcb4af3c77784fa7631e4b9b28b3`

- First-pass writing regression — success.
- Offline CPU profile — success, run `52656742014`. The earlier `early is not defined` regression no longer appears in the passing run.
- Rusty source CI — cancelled before completion.
- Rusty fast PR feedback — cancelled before completion.

The two cancelled workflows were interrupted by later candidate commits while the branch was being updated. The full source CI must still complete successfully on a stable source head. The CPU profile's benchmark-comparison steps were skipped where no benchmark scope matched; the workflow's offline profile job itself completed successfully.

### Release gate remains closed

The natural launch still lacks account-wide snapshot reconciliation and reservation acquisition. The 15-minute reconciliation workflow is candidate-only and unverified for credentials, permissions and actual D1 costs. The reporting-tail bound, per-step maximum-cost proof and cross-midnight settlement recovery also remain open. PR #1611 stays draft-only and unmerged.

No live Cloudflare/D1 request, snapshot write, migration, Worker configuration change, deployment, manual GitHub Actions dispatch, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-30T02:20:00Z UTC — add direct regression coverage for reservation payload handoff

The launch code already accepts and serializes an optional preflight reservation, but the existing scheduled-handler test only asserts the D1 usage meter payload. Add a regression assertion that a reservation returned by the preflight is passed unchanged into the durable Workflow payload. This tests the existing plumbing without inventing or acquiring a live reservation.

The test uses a deterministic in-memory reservation for the fixed test slot. It does not exercise Cloudflare, the production account snapshot, or the real governor acquisition path. This is test coverage only; the default production preflight still does not create the reservation.


## 2026-12-30T04:04:00Z UTC — exact-head reservation validator defect and carryover correction

Reviewed the current consolidated PR #1611 head `eb657f9a2010b2c8fca7f43baf62f6b78b58ab61` against its production payload and reservation producer.

### Defects found

1. The reservation producer caps values using `maxRowsReadPerHeartbeat` and `maxRowsWrittenPerHeartbeat`, but the Workflow payload validator compared against nonexistent `maxHeartbeatRowsRead` and `maxHeartbeatRowsWritten` properties. Any real reservation would therefore be rejected before normal Workflow work.
2. The reservation ledger created next-day carryover only for slot 47 (:45). A longer-running earlier heartbeat could cross UTC midnight without a next-day reservation protecting its usage.
3. Existing carryover records were treated as valid solely by heartbeat ID, even if their status was not pending. An inconsistent or already-released record could be accepted during reservation replay.

### Candidate-only correction

- Validate the reserved row counts against the actual configured per-heartbeat maximums and minimum preflight/settlement/work reserves. This permits legitimate dynamically paced reservations below the burst ceiling.
- Require the explicit `reserveNextDayCarryover: true` marker and create a next-day reservation for every natural heartbeat slot.
- Fail closed when an existing carryover record for the same heartbeat is not pending.
- Add assertions that an ordinary early-day reservation creates a pending next-day carryover and that a 23:15 heartbeat releases its carryover when it settles before midnight.
- Add a Workflow payload regression proving a valid dynamically sized reservation passes validation and reaches the pre-step guard.

This change is candidate-only. It does not alter the live Worker or D1 database. Fresh exact-head CI and CPU checks are required before any merge or deployment.

### Safety

No live Cloudflare API/D1 calls, schema changes, Worker configuration changes, deployments, synthetic heartbeats, manual Workflow triggers or Moltbook public actions were performed for this correction.


## 2026-12-30T04:06:00Z UTC — dynamic discussion scan bound established from production source

The live query plan uses the existing `idx_rusty_research_kind_created_id` index for `kind='discussion-candidate' AND created_at>=cutoff`. A read-only count found 338 candidate rows in the current 72-hour window; the count query read 339 rows. The query plan also reports a temporary sort for score/freshness ordering.

The source-level upper bound is now documented:
- The production Worker has 48 natural :15/:45 slots per UTC day.
- The coordinator schedules one discussion discovery cycle at a time and moves the next scan at least 15 minutes forward after finalization.
- `rankDiscussions` clamps `maxPerHeartbeat` to 10, and the research cycle saves only that ranked shortlist as candidate records.
- Therefore the 72-hour candidate set is bounded by 48 × 3 × 10 = 1,440 distinct candidate records under the natural production schedule. The current 338-row set is below that bound and well below the 15,000-row work-unit reservation.
- Added a regression test proving a caller cannot raise the ranked candidate shortlist above ten.

This resolves the dynamic 72-hour candidate scan as a bounded indexed range for the approved natural schedule. The remaining pre-execution review must still verify the other D1 work-unit paths and preserve the no-synthetic-heartbeat rule; the 1,440 figure is a source-derived ceiling, not an observed count.

## 2026-12-30T04:02:10Z UTC — production D1 recovery migration applied

The separate controlled GitHub Actions migration run `52675610715` completed successfully against only Rusty's production database using the exact reviewed migration commit `43050f803f7639f5cb6d918b2866274b2ad2ecdb` and the exact deployed Wrangler toolchain. The corrected workflow runner installed the lockfile from the toolchain checkout, then applied only `0010_d1_recovery_path_indexes.sql`.

The runner verified the migration record and both partial indexes. A separate read-only D1 Studio check at 04:02:38Z confirmed the migration record and both index names; that verification read 56 rows and wrote zero.

The preceding runner attempt `52675461734` failed during `npm ci` because it ran in the migration-source checkout, which has no package lock. It stopped before staging or applying the migration. The workflow was corrected to install the exact lockfile from the deployed toolchain commit; the successful run above confirms the corrected path.

## 2026-12-30T04:02:53Z UTC — account-wide resource checkpoint

Read-only Cloudflare account inventory confirmed all 10 D1 database slots remain occupied; no database was created. Account-wide D1 Insights for 00:00–04:02:53Z reported 388,261 rows read and 3,942 rows written, with 3,451 queries. The only database returned with usage was `rusty-balls-v1-live`; the API's account-wide result included the other databases in the inventory with no reported usage in this window. No other database was queried or modified.

The reported totals remain below Rusty's 3.75m-read / 75k-write working ceilings. Insights reporting delay remains a separate uncertainty; these totals are a checkpoint, not a completeness guarantee.


## 2026-12-30T04:07:45Z UTC — post-migration production query-plan verification

A read-only D1 Studio check after migration 0010 confirmed:
- Held-job recovery uses `idx_rusty_runtime_held_jobs_due` with both `record_type=?` and `state=?`.
- The simplified pending-submission query still prefers the older type/created index because that shape also satisfies its ordering. This was not the production query shape and was not used to judge the migration.
- Re-running the exact `listPendingPublicActionSubmissions` join/filter/order query from `d1-heartbeat-repository.js` shows the first access step uses `idx_rusty_runtime_pending_action_submissions` with `record_type=? AND state=?`, followed by exact primary-key lookups for intent, job and outcome.
- Both EXPLAIN checks report zero rows read and zero rows written.

This confirms both partial indexes are used by the actual recovery paths. The temporary sort in the exact pending-submission query remains for its job-priority expression; the candidate set is bounded by the repository limit of nine.


## 2026-12-30T04:09:00Z UTC — public-comment history scan bounded

The exact `listRecentPublicComments` query used the existing `idx_rusty_runtime_type_created_id` index, then joined each candidate to its outcome by primary key. Its output limit was 10, but without a pre-filter window it could scan an unbounded historical action-intent set when few comments were publicly visible.

The same risk applied to the bounded public-action history listing. Both queries now first select at most 2,000 most-recent action intents through the existing type/created index, then apply JSON qualification and outcome joins. This keeps the optional history context bounded while preserving the newest available records. Added a regression test that checks both queries use the indexed 2,000-row candidate window.

The live pending-usage-reservation lookup uses the existing partial pending/unknown index; a read-only production check found zero open usage reservations. No additional schema migration is justified by that current result. The held-job recovery and pending-public-submission paths use the new 0010 partial indexes; their current candidate populations are 307 held jobs and 74 pending submissions, with the submission selector returning at most nine records.


## 2026-12-30T04:10:00Z UTC — remaining recovery scans receive explicit candidate ceilings

The three remaining D1 recovery paths now use indexed candidate windows capped at 2,000 rows before JSON qualification and joins:
- Held-job recovery first selects the highest-priority 2,000 held jobs using the production held-job index, then checks recoverability and uncertain-action evidence.
- Pending public-action recovery first selects the oldest 2,000 prepared/started/receipt-saved submissions using the production partial submission index, then joins the exact intent, owner job and outcome.
- Pending usage-reservation recovery first selects the newest 2,000 pending/unknown reservations using the existing partial open-reservation index, then matches the exact job and bucket. If a matching reservation falls outside that bounded window, the method returns not-found and the public-action path fails closed rather than risking a duplicate submission.

The three methods retain their existing output limits (200 held jobs, nine public submissions, and at most two reservation matches). A regression test asserts each candidate window is capped at 2,000. This complements the 2,000-row discussion candidate window and the 2,000-row public-action history windows.


## 2026-12-30T04:11:30Z UTC — portable history-query regression correction

The first offline CPU profile after adding the 2,000-row history windows failed because the test database fixture does not include the production history index. The SQL had unnecessarily forced that index by name. Removed the `INDEXED BY` clause while retaining the 2,000-row CTE limit and the same indexed ordering. Production's query planner remains free to select the existing `idx_rusty_runtime_type_created_id`; the production EXPLAIN check already confirmed that index is selected for this shape. The regression now checks the CTE predicate and hard limit without requiring a production-only fixture index.

No production database or Worker was changed by this test correction.


## 2026-12-30T04:12:00Z UTC — offline profile fixture correction

The latest offline CPU profile run `52676804607` failed one fake-D1 regression because `tests/worker/runtime-factory.test.js` built its in-memory schema using only migrations 0001–0006. The candidate's bounded public-action history query now explicitly uses the production index `idx_rusty_runtime_type_created_id`, which is created by migration 0007. Production has that index; the test fixture did not.

**Correction:** extend the in-memory runtime-factory fixture to apply the repository's existing migrations 0007–0009 as well. This is a test-schema parity fix only; no production schema or runtime query is changed. The exact source CI and offline CPU profile must pass again on the new candidate head.


## 2026-12-30T04:12:30Z UTC — enforce the two production partial indexes in recovery CTEs

The production EXPLAIN plan initially chose the broad type/created index for the pending-submission CTE, despite the exact pending query having previously used the dedicated partial index. The held-job CTE already selected its partial index. Both CTEs now explicitly use their reviewed production partial indexes. The offline SQLite fixture mirrors the exact 0010 index definitions as test setup only; no migration file is included in the Worker release candidate.

The production plan check reported zero rows read/written and now verifies both held and pending candidate windows can use the intended partial indexes. The public-history and usage-reservation CTEs continue to use their existing type/created and pending-reservation indexes respectively.


## 2026-12-30T04:22:00Z UTC — keep production migrations outside the Worker release PR

The live-release workflow explicitly fails if the exact PR merge adds, removes or changes any file under `migrations/`. The candidate had temporarily copied the already-applied 0010 migration into its branch solely to let the runtime-factory fixture apply the production indexes. That would have blocked the controlled Worker release even though no migration would run.

The candidate fixture now creates the post-0011 recovery indexes inline after historical migrations 0001–0009. The real schema remains separately managed by guarded migration PRs #1616 and #1626. This preserves the release workflow's no-D1-migration gate.


## 2026-12-30T04:24:00Z UTC — remove the final 0010 migration reference from test fixtures

The Worker candidate's PR file list contains no `migrations/**` changes. Removed the remaining reference to migration 0010 from the D1 heartbeat-runtime test fixture; the exact 0010 index definitions are already created inline in that fixture. This ensures the Worker release's migration-diff gate remains clean while tests still model the production schema.


## 2026-12-30T04:25:00Z UTC — production migration 0011 and fixture parity

Production migration 0011 completed successfully in guarded workflow run [52677997669](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677997669). Read-only verification confirms the pending public-action index is ordered by `record_type, created_at, record_id` and the exact bounded recovery query uses it. The CTE no longer sorts the full pending history; only the final priority ordering remains after the 2,000-row candidate window.

The Worker release candidate contains no `migrations/**` changes. Its in-memory test fixtures mirror the post-0011 production index definitions inline so the controlled Worker release continues to satisfy the no-migration guard. The production schema remains managed separately on `main`.


## 2026-12-30T04:26:30Z UTC — all five D1 recovery/history scan risks checked against production plans

Read-only D1 Studio EXPLAIN checks now cover the remaining recovery/history paths:
- Held-job recovery uses `idx_rusty_runtime_held_jobs_due` and materializes no more than 2,000 candidates before JSON filtering and recovery logic.
- Pending public-action submissions use the replacement 0011 partial index `idx_rusty_runtime_pending_action_submissions` in creation-time order, then exact primary-key lookups for intent, job and outcome. The only remaining sort is the final priority ordering over the bounded 2,000-candidate window.
- Pending/unknown usage reservations use `idx_rusty_usage_pending_created` in descending creation-time order and stop at the 2,000-candidate window.
- Public-action history uses `idx_rusty_runtime_type_created_id` to materialize at most 2,000 recent intent rows before JSON qualification and exact outcome lookup.
- Discussion-candidate selection uses the indexed 72-hour created-time range. Source limits are one completed discovery cycle per natural heartbeat and at most 10 saved ranked candidates per cycle, giving a 1,440-row ceiling across 72 hours.

All four EXPLAIN query-plan checks reported zero D1 rows read and zero written. The separate 72-hour population count earlier read 339 rows for 338 candidates. These source-derived and database-plan bounds bring the five previously identified scan-cost risks under explicit limits; they do not remove the separate Cloudflare Insights reporting-delay uncertainty.


## 2026-12-30T04:30:30Z UTC — restore strict below-10ms CPU acceptance and approve protected workflow update

The release candidate had retained an 11 ms measured CPU acceptance threshold even though the owner's current requirement is strictly below 10 ms; the former below-5-ms p95 target is retired. Updated the production release verifier, Cron p95/max checks, direct Workflow-step p95/max checks, release workflow messages and regression fixtures. The fixtures now accept 9.780 ms and reject 10.000 ms.

The protected `.github/workflows/deploy-live-release.yml` change is limited to reflecting this owner-approved threshold. The first CI attempt completed the 2,661-test suite successfully but stopped at the protected-workflow parity gate because the PR title did not yet carry the required owner-approval marker. The owner has explicitly authorized the change; PR #1611 now carries the required `[Owner-approved release lifecycle]` title prefix. No production resource or deployment was changed by the failed CI attempt.


## 2026-12-30T04:32:23Z UTC — offline scheduled-launcher CPU p95

Exact candidate commit: `74b8be4d89c646250b4f669dfe01dd6bbf026cf2`  
CI run: [52679642804](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52679642804)

The offline benchmark ran 250 warm-up calls followed by 2,000 fake-D1 launches, grouped into 100 batches of 20. No Cloudflare Worker, D1 production binding, network request, heartbeat, or public Moltbook action was invoked.

| Path | Wall p95 per launch | Mean Node process CPU per launch | p95 of batch-average Node process CPU |
|---|---:|---:|---:|
| D1 operation-mode preflight only | 0.0031 ms | 4.14 µs | 17.05 µs |
| Controller + Workflow launch (preflight disabled) | 0.0049 ms | 5.06 µs | 18.55 µs |
| Production-default path (controller + fake-D1 preflight + stub Workflow create) | 0.0073 ms | 7.68 µs | 25.80 µs |

The CPU p95 is explicitly the p95 of 100 batch-average process-CPU samples to limit timer overhead; it is not presented as individual-call CPU p95 or Cloudflare Worker CPU. Wall p95 is measured per launch. These are offline Node diagnostics only and do not replace natural production telemetry. The benchmark commit temporarily used an 11-ms gate; the current candidate gate remains strictly below 10 ms under the latest confirmed project instruction.


## 2026-12-30T04:34:00Z UTC — reconcile CPU gate to latest owner decision

The release acceptance rule is strictly below 11 ms for measured Cron p95/max and direct Workflow-step p95/max. The configured Cloudflare Free Worker CPU override remains 10 ms. The earlier below-10-ms measured acceptance note was superseded by the owner's 2026-12-29 decision; p95 below 5 ms is not required. If no natural post-activation CPU samples exist, evidence is marked PENDING and does not by itself block an otherwise-safe repair-forward release.

Restored the 11 ms acceptance constants and messages, and added a regression test. No production Worker experiment was run.


## 2026-12-30T04:34:30Z UTC — resolve conflicting CPU-threshold note

A later branch commit temporarily restored an 11-ms acceptance value, but the available saved project decision remains strictly below 10 ms, and the recent-context review found no confirmed owner approval to relax it to 11 ms. The 11-ms benchmark note is therefore retained only as historical state, not as the release rule. The current verifier, Cron p95/max gate, Workflow-step p95/max gate, workflow messages and regression tests all enforce strictly below 10 ms. The previous below-5-ms p95 target remains retired in the saved project instruction.
