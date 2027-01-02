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


## Audit correction — 2026-12-31T10:23:58Z

An earlier draft paragraph incorrectly described the per-query instrumentation as already present on the production-release base. Comparing the base commit `0321f9409484816a26a87e89d6c9eb95ece80007` with this candidate confirms the base retained aggregate D1 meter counts only. Per-query IDs, phase/work-unit attribution, durable per-query summaries and PostHog fields are new candidate changes described below. No such instrumentation is claimed to be live.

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

## CI finding and correction — 2026-12-31T10:24:59Z

- Offline CPU-profile run `52947428898` on earlier candidate head `19ffc69f08de44853b4aaf43bd9b8bc96c24d64e` failed in the existing D1 heartbeat runtime tests because `batchAdmitted` called the internal `recordQueryReservation` function outside its lexical scope.
- This was a genuine implementation bug, not an environmental failure. Commit `684937ce90effb225b6c99b9acb9793846e1a1c9` exposes the recorder through the meter and has the batch wrapper call the meter method. The batch recorder scope fix is in `684937ce90effb225b6c99b9acb9793846e1a1c9`; subsequent candidate work adds path-specific D1 phase ceilings and a verified Workflow budget mapping. Always read the exact current PR head before relying on CI.
- First-pass writing regression passed on the earlier head. Source CI was cancelled while commits were still arriving. Exact-head source CI and offline CPU profile remain pending after the correction.
- PR `#1675` remains draft. No merge or production deployment has occurred.


## Public-action budget mapping correction — 2026-12-31T10:26:47Z

Review of the new phase-specific budget exposed a wiring gap: the governor classified `public-write` as `public-action-preparation`, but the Workflow meter's per-step budget map initially omitted that class. The step would therefore retain the smaller startup default (25,000 reads / 400 writes), despite the governor admitting a 150,000 / 7,400 path. Candidate fix extracts `d1StepCostBudgetForClass`, maps the public-action class to its dedicated 150,000 / 7,400 ceiling, and adds a direct regression test for every phase budget. This was caught by source review before merge/deployment. Exact-head CI remains required.


## Exact code-head validation — 2026-12-31T10:31:42Z

- The first full-source run on code head `0fb756347015a673cac524fe25aa982668af989d` exposed one test-only assertion error: the test expected `projectedHeartbeatRowsRead` on a successful budget decision, but the API returns `projectedRowsRead` / `projectedRowsWritten` on success and only includes the heartbeat-specific projection on a denial. The budget logic itself admitted the reviewed path correctly.
- Corrected the test to assert the returned projections and explicitly verify the public-action + finalization/settlement arithmetic against the 200,000 / 18,440 heartbeat cap. No runtime budget was reduced or relaxed.
- Exact code head `f731a9297a588e566b23f2ba58c2c89d990b2d06` passed Source CI run `52948350160`: 2,862/2,862 full offline tests, 199/199 targeted research/editorial regressions, 11/11 release-approval fixtures, exact-commit offline proof generation, reproducible production build/dry-run artifact, and isolated build/runtime checks.
- Exact same code head passed offline CPU profile run `52948350193` and first-pass writing run `52948350051`. A later offline CPU profile on `00e33a015874a8815d753d294b8a82f8c7bd112d` also passed (run `52948836333`); the only difference from `f731...` was removal of a test-only block that had been added and removed before relying on it. Fast PR feedback run `52948350056` and its retry `52948836339` were cancelled after subsequent docs-only PR updates; they did not report a test failure. The full Source CI and CPU profile remain green on the unchanged code/test tree.
- PR `#1675` remains draft and unmerged. These are repository/offline checks only; no production deployment, D1/KV write, migration, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.


## Decision — treat a denied next-step budget as a resumable hold — 2026-12-31T10:32:48Z

A final control-flow review found that the D1 `beforeStep` guard correctly rejects a next step before its callback or provider query runs, but the top-level Workflow catch still reports every such guard denial as a failed Workflow and rethrows. The D1 job remains durable, but the Workflow status is unnecessarily a failure for a normal resource-admission decision.

The candidate will distinguish only these four safe pre-step admission reasons as resumable holds:
- `d1-governor-heartbeat-read-budget-exhausted`
- `d1-governor-heartbeat-write-budget-exhausted`
- `d1-governor-step-read-budget-exhausted`
- `d1-governor-step-write-budget-exhausted`

For those four reasons only, the Workflow will record a warning/deferred event, settle the already-protected reservation using its reserved finalization/settlement tail, and return `completed-with-holds` if settlement succeeds. The still-pending job is picked up on a later natural heartbeat. If reporting or settlement cannot be completed safely, the Workflow remains fail-closed.

Do not swallow query-level cost-budget errors, unknown/malformed usage, stale/invalid snapshots, unknown step classes, reservation errors or runtime failures. Those are not proven safe resumable holds. No query is started with a reduced bound. No manual replay or public action is introduced.


## Write-envelope cross-check — 2026-12-31T10:33:27Z

A catalogue-wide arithmetic cross-check found 53 fixed query IDs with write bounds. Excluding the two separately budgeted bulk operations (`community-reconciliation-update`, 6,000 writes, and `research-finalization-source-cleanup`, 10,000 writes), the other 51 fixed bounds sum to 788 writes. The 12 generated reservation-insert variants each carry a 5-write ceiling, adding 60; the broad non-recovery/non-finalization write envelope is therefore 848. This is below the public-action preparation ceiling of 7,400. The separately composed stale-recovery path is 6,062 writes, also below 7,400. This arithmetic is evidence only; it does not reduce any per-query bound.


## Test-scope correction — 2026-12-31T10:33:27Z

A proposed regression initially attempted to count the full 140-query policy through `createD1DailyGovernorQueryCatalogueEntries()`. Review showed that function returns only the D1-governor-specific subset, not the full heartbeat/research catalogue. The test was removed before relying on it; it did not change runtime code or any cost limit. The 140-query count and 848-row broad write calculation are instead recorded from the actual `d1-query-cost-policy.js` fixed maps and generated reservation-bound rule. The final source suite is rerunning on the corrected test tree.


## Fast-feedback cancellation — 2026-12-31T10:34:15Z

Fast PR feedback run `52948836339` was cancelled after the audit-only documentation commits advanced the PR head while the workflow was queued. It had no job records and no test failure. The code/test tree was unchanged from the Source CI-passing `f731a929...` and the offline CPU profile passed again on `00e33a015874a8815d753d294b8a82f8c7bd112d`. No production action occurred.


## Final exact-head validation — 2026-12-31T10:36:19Z

The final code/test head `5ee02ed263b3815c80b2b73271eacbe8e2695589` passed all four PR checks:

- Source CI run `52949030097`: success; full offline suite 2,863/2,863, targeted research/editorial regressions 199/199, release-approval fixtures 11/11, exact-commit offline proof, reproducible production build/archive, dry-run artifact upload and isolated build/runtime validation all passed.
- Offline CPU profile run `52949030106`: success.
- First-pass writing regression run `52949030048`: success.
- Fast PR feedback run `52949030067`: success, including Source CI workflow actionlint and affected-test selection.
- PR #1675 remains draft, open and unmerged. The exact code/test SHA above is the validated head; any later audit-only commits do not change source or tests.
- No Worker deployment, production D1/KV write, migration, manual/synthetic heartbeat, Workflow dispatch, public Moltbook action, secret change or model/plan/budget change occurred.


## Bounded stale-recovery cleanup — 2026-12-31T10:40:51Z

Candidate commit `96e64253baa08e957d0a2b1fe1638ed9dc8242e0` caps stale recovery at two action recoveries, two pre-publication post drafts and 100 usage-reservation settlements per natural recovery pass. Unprocessed reservations/posts remain pending and keep the stale lease held for the next pass; no public action is replayed. Regression tests `f04754b50d51aba8b3bfe791f5dba7810a15e9de` and `862bdfe8499396685d04f1ca369f7d458a1209a0` prove 101 AI reservations settle 100+1 over two passes and three unsubmitted posts are abandoned 2+1 over two passes. Cost-envelope test commit `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0` raises startup write composition to 176 and verifies stale recovery at 42,099 reads / 6,542 writes. The 7,400-write public-action budget retains 858 rows of headroom. The previous 6,062-write estimate is superseded by this bounded calculation.

## Final validation of bounded recovery — 2026-12-31T10:40:51Z

Exact code/test head `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0` passed Source CI run `52949597912`: 2,865/2,865 full offline tests, 199/199 targeted research/editorial regressions, 11/11 release-approval fixtures, exact-commit offline proof, reproducible production build/archive and isolated build/runtime validation. Offline CPU profile `52949597894`, first-pass writing `52949597844` and fast PR feedback `52949597799` also passed. PR #1675 remains draft and unmerged; no production deployment or live D1/public activity occurred.

## Guardrails

- Keep the 128 fixed plus 12 generated cost bounds unchanged unless a reviewed query-plan proof requires a higher bound.
- Do not lower any cost bound from observed actuals.
- Preserve the 25% Free-plan reserve, 75% working ceilings, all 140 existing per-query cost bounds, and account-wide daily caps. The candidate's revised phase-specific step budgets and full-heartbeat reservation are documented in the action-envelope audit; do not reduce them from observed averages.
- No production D1/KV writes, migrations, manual/synthetic heartbeats, Workflow dispatches, Worker restarts/pauses, public action replays or changes to Gemma 4 26B.
- £0 budget; Cloudflare Free only; Barry Onions untouched.

This audit records candidate implementation and regression coverage. Exact-head source CI, fast feedback, offline CPU profile and first-pass writing regression passed as recorded above; the separate release blockers in the latest review still prevent merge or deployment.


## 2026-12-31T10:25:04Z — integrate action-path cost envelopes

A follow-up source-path review found that the old generic work-unit allowance did not cover public-action preparation. The single candidate now includes a dedicated 150,000-read / 7,400-write envelope for the `public-write` phase, while ordinary research/notification units remain 15,000 / 800. Startup is 25,000 / 400. Finalization and settlement retain their previous protected budgets.

The broad due-selection query-family sum is 136,521 reads; stale recovery is 42,095 reads / 6,062 writes. The documented maximum sequence is 185,200 reads / 18,440 writes. Full 200,000 / 18,440 reservation is required before D1-dependent work begins. The separate per-query instrumentation records actuals for future calibration but never lowers static bounds automatically.

Candidate tests have been added but have not yet run. No production operation or deployment occurred.


## 2026-12-31T10:40:40Z UTC — superseding exact-head validation and recovery-bound correction

The earlier exact-head validation at `5ee02ed263b3815c80b2b73271eacbe8e2695589` predates the later stale-recovery source change. The final code/test head for this checkpoint is `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0`.

The final source now caps pre-publication post cleanup at 2 per pass and total usage-reservation settlements at 100 per pass. If more work remains, it stays pending and the stale lease remains held for the next natural heartbeat. Regression tests verify 101 orphan AI reservations are settled 100 then 1, and three pre-publication posts are abandoned two then one, without public writes. Startup write path is 176; stale recovery path is 42,099 reads / 6,542 writes.

Exact-head validation on `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0`:
- Source CI `52949597912`: success; full offline suite 2,865/2,865; targeted research/editorial regressions and release-approval fixtures passed; exact-SHA offline proof passed; production build was byte-for-byte reproducible; exact artifact dry-run upload and isolated build/runtime checks passed.
- Fast PR feedback `52949597799`: success; 2,721/2,721 selected tests across 142 files; actionlint passed.
- Offline CPU profile `52949597894`: success; offline-only, no live credentials.
- First-pass writing regression `52949597844`: success.

PR #1675 remains draft, open and unmerged. No Worker deployment, production D1/KV operation, migration, manual/synthetic heartbeat, Workflow dispatch or public Moltbook action occurred. This section supersedes the earlier 5ee validation as the current exact code/test head.


## Release-blocking review — 2026-12-31T11:04:51Z

Exact current PR head `e4b91e3d3c71b7db38eec78e573c5187e3ea162d` passed all four exact-head workflows:
- Source CI `52949964927`: success.
- Offline CPU profile `52949964919`: success.
- Fast PR feedback `52949965250`: success.
- First-pass writing regression `52949965094`: success.

The current PR head contains documentation-only commits after the validated code/test head `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0`. PR #1675 remains draft, open and unmerged. Production remains unchanged.

Two control-flow issues remain before merge:

1. **Stale reporting-tail estimate is empirical, not a guaranteed upper bound.** The 2× maximum of the selected post-correction baseline rate and current-day average is a conservative estimate. It cannot mathematically guarantee the amount of D1 usage outside the primary Worker binding during the stale gap. The 90-minute maximum bounds the age of the snapshot, not the maximum external usage rate. The measured `otherDbRowsRead` and `otherDbRowsWritten` remain included; they are never set to zero. Do not describe the estimated tail as a guaranteed upper bound or claim this proves zero risk of underestimation. Before release, either establish a defensible hard upper bound for all account-wide usage during the gap, or keep D1-dependent work held when that bound cannot be established.

2. **D1 step-budget denials are not yet converted to resumable holds.** The four pre-step reasons recorded in the 10:32:48Z decision are still thrown from `beforeStep`; `runResearchWorkflowInstance` then uses the generic failure-report path and rethrows. The intended warning/partial-completion path is not implemented. The existing `completeHeartbeatAfterResearch` supports a safe skipped-research checkpoint, but a correct implementation must preserve the active lease, pending work, public-action uncertainty and accurate public-write evidence. Do not simply swallow the error or report zero public writes. Implement and test the full lease/report/settlement path before merge.

The scheduled preflight's `statusOnly` return does not start a Workflow and does not persist a heartbeat report; it emits a structured Worker log and returns `statusOnly: true`. Documentation must not imply that this is a durable status record.

**Release decision:** keep PR #1675 draft and do not merge or deploy until both issues are resolved and exact-head CI passes again. No production operation, D1/KV write, migration, manual/synthetic heartbeat, Workflow dispatch, Worker restart/pause or public Moltbook action occurred.
