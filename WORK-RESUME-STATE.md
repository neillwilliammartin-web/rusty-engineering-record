## 2027-01-01T01:33:00Z — exact-head validation and additional offline DO proofs

Resume from [CURRENT-HANDOVER-2027-01-01-0133.md](CURRENT-HANDOVER-2027-01-01-0133.md).

- Sole open PR: #1675, draft/unmerged; branch `feat/d1-query-cost-observability-20261231`.
- Exact PR head: `dbcfb72c435988d2067659f695aed40aa45645fd`; base release SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact-head checks: 5/5 passed; Source CI 3,054/3,054.
- Ordinary-comment producer: fresh global-feed/search posts only, valid source timestamp within 72 hours, deterministic job, AI proof, saved editorial review, replay reconciliation, D1 history/cursor lifecycle and source-read ordering tested. Its specialised first-discussion prompt/Gemma model charges the `aiCommunityComments` budget lane; community thread participation remains in `aiInitialDiscussionComments`.
- D1-to-DO community seed adapter: read-only, bounded, settled-only import; pending/uncertain rows are surfaced and seed gate rejects unresolved holds. Offline only, not live binding.
- DO notification storage/cursor proof: idempotent inbox event persistence and atomic page-cursor/scan-cursor commit using the DO state-machine repository. Offline only, not full synchronizer or reply path.
- Report preservation/full-instance regression, 48-slot actual entrypoint/PostHog and 2,208 worst-case accounting pass. Settlement catch path is same-identity replay, not a distinct retry.
- Work list must show before %, after %, and pp change. Investigation alone does not increase completion.
- Continue on PR #1675 only. Do not create parallel candidates. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / all caps and safety gates.
- Remaining work: full stale-D1 runtime, live D1-to-DO integration, full notification sync/reply/ack, stale-D1 AI reservation authority, account-wide DO capacity, full 50-draft/repair workload proof, distinct settlement retry if needed, and rendered public Verified acceptance.

---

## 2027-01-01T01:32:00Z — DO notification storage/cursor proof and exact-head validation

Resume from [CURRENT-HANDOVER-2027-01-01-0132.md](CURRENT-HANDOVER-2027-01-01-0132.md).

- Sole open PR: #1675, draft/unmerged; branch `feat/d1-query-cost-observability-20261231`.
- Exact PR head: `dbcfb72c435988d2067659f695aed40aa45645fd`; base release SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact-head checks: 5/5 passed; Source CI 3,054/3,054.
- Ordinary-comment producer: fresh global-feed/search candidates only; timestamp required within 72 hours. Community submolt candidates stay thread-participation. Deterministic job identity, AI proof, saved editorial review, candidate reconciliation and D1 history/cursor handling are tested.
- DO notification storage/cursor integration: DO state-machine repository persists inbox events idempotently and commits inbox page cursor plus scan-cursor reset atomically. This is a storage/cursor slice only, not full notification execution or public replies.
- Saved-report overwrite/full-instance late-failure regression passed; 48-slot actual entrypoint/PostHog workload and 2,208-step worst-case/mixed-path accounting passed; settlement catch path is same-identity replay, not a distinct retry.
- User requires every work-list update to show before %, after %, and percentage-point change. Investigation alone does not increase completion.
- Continue on PR #1675 only. Do not create a parallel runtime candidate. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / all caps and safety gates.
- Remaining work: complete stale-D1 public activity, full notification synchronizer/AI reservation/reply path, production DO integration/capacity proof, stale-D1 AI reservation authority, full AI workload proof and rendered public acceptance of ordinary-comment posts.

---
## 2027-01-01T01:31:20Z — source-read ordering and exact-head validation

Resume from [CURRENT-HANDOVER-2027-01-01-0131.md](CURRENT-HANDOVER-2027-01-01-0131.md).

- Sole open PR: #1675, draft/unmerged; branch `feat/d1-query-cost-observability-20261231`.
- Exact PR head: `dbcfb72c435988d2067659f695aed40aa45645fd`; base release SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact-head checks: 5/5 passed; full offline suite, reproducible build, exact-prebuilt upload dry-run and isolated Worker/D1/KV/Activity-Control dry-runs passed.
- Normal-D1 global-feed ordinary-comment producer is implemented. Global posts need fresh source timestamps; community-feed items remain thread participation. AI proof, self-check and editorial review required. Candidate wake/replay reconciles saved job without a second draft.
- D1 candidate history treats `comment-queued` as queued/terminal and preserves `commentDraftedAt`.
- Ordinary-comment source GET now runs after shared daily cap and profile-pacing checks, before intent persistence and submission; full-cap regression proves zero GETs and zero public writes.
- Work list percentages and department scorecard: see current handover. Every work-list update must show before %, after %, and pp change; investigation alone does not increase completion.
- Continue on PR #1675 only. Do not create parallel candidates. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / all caps and safety gates.
- Remaining blockers: full stale-D1 activity, live DO integration/capacity proof, stale-D1 AI reservation authority and full AI workload proof.

---
## 2027-01-01T01:25:00Z — ordinary-comment producer and exact-head validation

Resume from [CURRENT-HANDOVER-2027-01-01-0125.md](CURRENT-HANDOVER-2027-01-01-0125.md).

- Sole open PR: #1675, draft/unmerged; branch `feat/d1-query-cost-observability-20261231`.
- Exact PR head: `002a4038f0c58ed3c285d8bb8fb0ceb9ee3adfc8`; base release SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact-head checks: 5/5 passed; Source CI 3,050/3,050.
- Ordinary-comment producer: fresh global-feed/search candidates only; timestamp required within 72 hours. Community submolt candidates stay thread-participation. Deterministic job identity, AI proof, saved editorial review, candidate reconciliation and D1 terminal/history/cursor handling are tested.
- Saved-report overwrite protection/full-instance late-failure regression passed; 48-slot actual entrypoint/PostHog workload and 2,208-step worst-case/mixed-path accounting passed; settlement catch path is same-identity replay, not a distinct retry.
- User requires every work-list update to show before %, after %, and percentage-point change. Investigation alone does not increase completion.
- Continue on PR #1675 only. Do not create a parallel runtime candidate. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / all caps and safety gates.
- Remaining work: complete stale-D1 public activity, production DO integration/capacity proof, stale-D1 AI reservation authority, full AI workload proof and rendered public acceptance of the ordinary-comment lane.

---
## 2027-01-01T01:12:01Z — current candidate validation checkpoint

Resume from [CURRENT-HANDOVER-2027-01-01-0112.md](CURRENT-HANDOVER-2027-01-01-0112.md).

- Sole open PR: #1675, draft/unmerged; branch `feat/d1-query-cost-observability-20261231`.
- Exact PR head: `cdeae3a1454f1e8977044695873165c4fbc9ecc4`; base release SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact-head checks: 5/5 passed; Source CI 3,046/3,046.
- Full-instance report-preservation regression passed; 48-slot full workload now executes the real entrypoint PostHog step; separate 48-slot accounting harness proves 2,208 worst-case steps/day and mixed status-only/failure accounting.
- Settlement catch-path uses the same durable identity; repeated call is replay, not a true retry. Unresolved result remains fail-closed.
- User requires every work-list update to show before %, after %, and percentage-point change. Investigation alone does not increase completion.
- Continue on PR #1675 only. Do not create a parallel runtime candidate. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / all caps and safety gates.
- Remaining work: complete stale-D1 public activity, production DO integration/capacity proof, ordinary-comment producer, stale-D1 AI reservation authority and full AI workload proof.

---
## 2027-01-01T01:05:27Z — current candidate checkpoint

Resume from [CURRENT-HANDOVER-2027-01-01-0105.md](CURRENT-HANDOVER-2027-01-01-0105.md).

- Sole open PR: #1675, draft/unmerged; branch `feat/d1-query-cost-observability-20261231`.
- Exact PR head: `786fc07ebc9c221760aee174c8f568378184301a`; base release SHA: `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact-head checks: 5/5 passed. No merge, deployment, production D1/KV write, migration or public Moltbook action.
- Latest source change narrows report-persistence checkpointing to exact report-step phases. Full-instance late-completion-failure regression remains outstanding.
- The user requires every work-list update to show before %, after %, and percentage-point change. Investigation alone does not increase completion.
- Continue on PR #1675 only. Do not create a parallel runtime candidate. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / all caps and safety gates.
- Next: add full-instance report-persisted-then-late-failure regression; preserve the pre-report failure test; then prove actual 48-slot entrypoint/PostHog accounting and settlement identity.

---
## 2026-12-31T09:36:00Z UTC — resume checkpoint after workspace cleanup

Resume from [CURRENT-HANDOVER-2026-12-31-0936.md](CURRENT-HANDOVER-2026-12-31-0936.md).

- Release branch head: `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`.
- Production Worker version: `ed286880-b8d2-4d7a-8f2b-93a936b0f16a`, 100% traffic; deployment ID `1368d8ed-5b5f-4397-81c9-4e6cde0c67ff`.
- Open PRs: zero at 09:36:00.036Z.
- Recycle-bin batch 1 complete: exact-SHA snapshots for merged PRs #1668, #1670 and #1672. Original refs retained and independently verified.
- Next work is natural-heartbeat acceptance only when due; do not use synthetic heartbeats, manual dispatch, challenge replay or public-write probes.
- Keep operational acceptance distinct from release and documentation success.

---

## 2026-12-31T09:06:04.750Z UTC — exact 05:15 pre-Workflow deferral proven; PR #1669 under validation

- Current production release branch head: `98d7b6bac1dac1e2b925f815ca38f1560597c704` (PR #1668 merge).
- PR #1668 fixed the exact D1 governor initialisation step classifier. Its merge-head Source CI run 52935483600 and first-pass writing run 52935483636 both passed. The controlled release run 52935483598 failed only at the final Workflow CPU evidence check.
- The 05:15 UTC Cron was not missing: natural Worker invocation completed successfully at 7 ms CPU. Cloudflare Workers Observability independently returned one exact event for Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`: status `d1-budget-deferred`, reason `d1-account-usage-snapshot-stale`, error `RST-RES-006`, zero Workflow steps and zero public writes. Exact Workflow instance lookup for `rusty-online-20261231051500000` returned HTTP 404 / `workflows.api.error.instance.not_found`. Full evidence: `docs/evidence/2026-12-31-exact-pre-workflow-d1-deferral.md`.
- PR #1669 is the sole open runtime/release-verifier candidate: branch `fix/rusty-preworkflow-deferral-release-gate-20261231`, exact head `8b648c28bc4fc55d015d8c0f13c0b46b8fb1459e`, base `rusty-production-release-20261211` at `98d7b6bac1dac1e2b925f815ca38f1560597c704`. It records one immutable exact deferral and tests that every other missing Workflow remains a hard blocker; missing CPU stays unavailable, never PASS.
- Exact-head CI is queued, not passed: Source CI 52936568105; fast PR feedback 52936568127; offline CPU profile 52936568121; first-pass writing 52936568110. PR #1669 is open, mergeable and unmerged.
- Production remains Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`, deployment `e24e2c24-3acb-4c27-9d25-7e2dafcdeaf7`, 100% traffic; Cron remains `15,45 * * * *`. Workflow `rusty-research-workflow` remains version `da65d955-0d89-409b-89d5-fac30d2faa50`, with 87 complete, 53 errored, zero queued/running/paused/waiting/unknown. No deployment has occurred for PR #1668 or #1669.
- The old 04:03 handover's “fresh explicit approval required” sentence is superseded by the standing owner authority in `AGENTS.md` (recorded 2026-12-23T23:20:27Z), which authorises safe investigation, implementation, testing, merge and deployment without repeated per-release approval. User also explicitly instructed “Investigate fix test and deploy”. No further approval prompt is needed for a routine safe release.
- Safety remains unchanged: £0 / Cloudflare Free, Gemma 4 26B, public-only, unchanged limits/reserves/Cron/bindings/secrets, no synthetic heartbeat/challenge replay/blind public retry/manual restart/pause, no D1 writes/migrations, and manual owner-triggered emergency rollback only.
- Next: wait for all four exact-head checks on `8b648c28...`; resolve any failures on the same candidate; only merge when every required gate passes. Then allow the normal controlled release workflow to deploy and independently verify exact Worker version/source/bundle, 100% traffic, Workflow resource and unchanged Cron. Natural heartbeat and rendered public-item acceptance remain separate after deployment.

---

## 2026-12-31T04:03:15Z UTC — PR #1611 latest exact-head checks and D1 freshness gate

- Latest candidate head observed: `1ce059c408df45b2f80cfb0517852985fee73aa6`; base `rusty-production-release-20261211` remains exactly `b5e0248095ff46fc4933b48b5b759b023c206d50`.
- Exact-head checks: Source CI 52898132164 passed 2,833 tests, 199 workflow tests and 11 release-approval fixtures, with reproducible production build and isolated dry-runs; offline verification 52898132151, offline CPU profile 52898132152 (diagnostic only), first-pass writing 52898132150 and Cron watchdog 52898132167 passed. Fast PR feedback 52898132189 remains pending. This is 5/6, not full validation.
- Candidate D1 snapshot freshness was raised from 25 to 35 minutes; the conservative estimate horizon rises from 30 to 40 minutes. The x2 multiplier, 25% reserve and fail-closed checks are unchanged. Exact-head CI passed the source suite, but fast PR feedback remains pending.
- Latest successful account-wide poller run 52893835141 was retrieved 03:26:44Z and is now older than the 35-minute freshness bound. Do not manually dispatch or query production D1; wait for the next natural scheduled poller run.
- Migrations 0012 and 0013 are applied and verified. PR #1611 remains open/draft/unmerged/undeployed. Fresh explicit approval is required before merging to the production release branch.
- No Worker deployment, Workflow dispatch, manual/synthetic heartbeat, challenge replay or public Moltbook action occurred.

---

## 2026-12-31T03:56:30Z UTC — migration 0013 independently verified in production

- Owner manually dispatched the separate read-only verification workflow at 03:51:54Z. Workflow run **52896942002**, attempt 1, succeeded; job **163762258297** completed successfully.
- The workflow checked the production D1 migration ledger and `sqlite_master`, confirming exactly one `0013_rusty_terminal_job_updated_index.sql` ledger entry, the expected index name, and the exact reviewed partial-index SQL definition.
- Its separate `EXPLAIN QUERY PLAN` readback named `idx_rusty_runtime_terminal_jobs_updated`. The verifier emitted `definitionMatches: true` and `queryPlanUsesIndex: true`.
- This confirms the migration and index are present and the intended terminal-job query uses the index. The original migration-apply workflow's compound jq failure remains unexplained; it is no longer a production-state uncertainty.
- PR #1640 (read-only verifier and regression tests) merged to main at 03:50:20Z, merge commit `a854adbf4cf9d812443fbdca2ea95749ad7534c7`. Main evidence update: `docs/evidence/2026-12-31-terminal-index-0013-postapply-verification-audit.md`.
- PR #1611 remains **OPEN / DRAFT / UNMERGED / UNDEPLOYED**, exact head `a596405365a0f31b35fa066608036e53e8f5cb23`. All six required exact-head workflows pass: Source CI, fast feedback, offline CPU profile (diagnostic only), offline verification, first-pass writing and independent Cron watchdog.
- The next release gate is a full fresh review of the exact candidate, controlled release workflow and account-wide estimated D1 headroom, followed by **separate fresh explicit owner approval for Worker deployment**. Merging PR #1611 triggers the controlled Worker deployment; migration approval does not authorise deployment.
- Do not rerun migrations 0012 or 0013. Do not deploy or perform public Moltbook actions without their separate approvals. No automatic rollback; manual repair-forward only.
- No Worker deployment, runtime Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action occurred in the read-only verification.
- Preserve £0 spend, Cloudflare Free, Gemma 4 26B, public-only behaviour and all existing safety gates.

---

---

## 2026-12-30T13:12:23.131Z UTC — D1 first() wrapper regression identified

**Recorded:** 2026-12-30T13:12:23.131Z UTC  
**PR #1611:** OPEN / DRAFT / UNMERGED / NOT DEPLOYED  
**Current PR head:** `80f4c1261e02957984575994d89461bdd5f78011`  
**Last passing code/test head:** `6cbeed60319a6761e1d28a5635615c2056a81afc` (2,699/2,699 source CI; no source fix for this new finding yet).

### New confirmed finding
- `src/persistence/d1-usage-meter.js` metered statement `first(columnName)` invokes the underlying statement's `all()` and takes the first row. It never invokes provider `first()`.
- This can fetch/materialise every matching row where SQL itself does not constrain results to one, defeating the caller's one-row request and increasing D1 work/memory. The current test in `tests/persistence/d1-usage-meter.test.js` explicitly expects 3 `all()` calls and zero provider `first()` calls, so it codifies the substitution instead of detecting it.
- Audit evidence added to PR branch: `docs/evidence/2026-12-30-d1-first-method-regression.md`.
- This was identified after the successful source CI on code head `6cbeed...`; that CI does not prove this behaviour safe and does not cover a correction.

### Next safe engineering step
Inventory every production call site routed through the repository `first` helpers and classify whether its SQL provably returns at most one row (unique key, aggregate, or INSERT RETURNING) versus potentially many. Then choose a safe correction: preserve native provider `first()` and represent missing row metadata as unknown, or convert only individually reviewed queries to explicit bounded SQL and `all()`. Do not blindly append `LIMIT 1`; preserve exact ordering, null/column and RETURNING semantics. Add fake-provider tests asserting native `first()` is used for unbounded cases and that unknown metadata is never fabricated. Re-run exact-head CI after source changes.

### Existing hard release gates remain
Universal D1 pre-execution admission; verified 5,000-row job-history reader compatibility; account-wide Insights completeness; natural production Cron/Workflow CPU evidence; separately authorised research index migration. No live Cloudflare calls, production D1 operations, deployments, manual/synthetic heartbeats, challenge replay or public Moltbook actions. Keep PR #1611 draft/unmerged. Preserve £0, Cloudflare Free, Gemma 4 26B; do not touch Barry Onions.

---

## 2026-12-30T13:11:22.170Z UTC — PR #1611 schedule change conflicts with canonical production Cron

**Recorded at:** 2026-12-30T13:11:22.170Z UTC  
**PR #1611 branch head:** `faf82310ad1e577d498792faacbe735dd4efbc2f`  
**Evidence:** `docs/evidence/2026-12-30-natural-cron-schedule-conflict.md` (PR branch; read-back verified).

- Candidate `wrangler.production-live.jsonc` and `src/worker/scheduled-handler.js` use `10,40 * * * *`.
- The production release branch and canonical `main` Wrangler config both use `15,45 * * * *`; `main/AGENTS.md` also says the production Cron is :15/:45 and ordinary work must not change it.
- PR #1611 additionally changes the controlled release verifier, manual emergency rollback checks, source-CI assertions and release summaries to accept :10/:40. This is not an unchanged-schedule promotion against the current release base.
- Project history contains a conflicting indication that :10/:40 was intended to supersede :15/:45. Do not resolve this by assumption. Keep PR #1611 draft/unmerged and do not promote until the owner-approved intended schedule is reconciled in canonical decision/handover docs and the release base. No live Cloudflare schedule read or mutation was performed.
- If :15/:45 is confirmed, restore all candidate schedule references consistently. If :10/:40 is confirmed, make it an explicit, separately validated schedule-change decision on canonical main and the production release base, with independent live Cron readback before release.

---

## 2026-12-30T13:10:55.623Z UTC — D1 SQL execution paths inventoried; no raw binding bypass found in reviewed standard paths

**Recorded at:** 2026-12-30T13:10:55.623Z UTC  
**PR #1611 branch head:** `e9c4ef0288cc8b7a04f6e131847a6e582f20d57e`  
**Evidence:** `docs/evidence/2026-12-30-d1-sql-entrypoint-inventory.md` (PR branch; read-back verified).

- Inspected 15 D1/persistence/research/Worker modules from the exact PR branch tree. In the standard scheduled Worker path, preflight wraps the DB and shares the same meter with runtime construction; `createD1HeartbeatRuntime` wraps the raw binding before repository use. Durable Workflow steps also construct metered wrappers. No separate unwrapped `env.DB` execution path was found in this inspected set.
- This narrows the issue: **metering coverage is present in the inspected standard paths, but there is still no universal pre-execution admission guard.** The wrapper executes D1 operations before collecting metadata; unknown SQL/metadata cannot be rejected before work begins.
- Next offline task: inventory exact SQL shapes and finite variants; classify point lookups versus range scans; prove candidate bounds/index semantics; then design fail-closed execution admission with deny-before-underlying-call tests for all methods and mixed batches. LIMIT alone is not a scan proof.
- No runtime code/schema change or live production operation was made in this inventory.

---

## 2026-12-30T13:10:16.381Z UTC — PR #1611 exact-head CI complete; D1 admission guard still open

**Recorded at:** 2026-12-30T13:10:16.381Z UTC  
**Repository:** `neillwilliammartin-web/rusty-engineering-record`  
**Candidate branch:** `fix/rusty-d1-governor-20261230`  
**PR:** [#1611](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1611) — OPEN / DRAFT / UNMERGED / NOT DEPLOYED  
**Code/test SHA:** `6cbeed60319a6761e1d28a5635615c2056a81afc`  
**Latest documentation-only candidate SHA:** `f55191d45f37e2fd7cf199d8a6d9a169d5691c57`

### Confirmed progress
- Exact-head Source CI run [#52755820452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52755820452) completed successfully at **2026-12-30T13:09:09Z**. Logs report targeted regression group 192/192, release-validator fixtures 11/11, and full offline suite **2,699/2,699**.
- Exact-commit offline proof, production build dry-run, repeat-build reproducibility, deployable archive verification, exact prebuilt candidate artifact/manifest, isolated build and isolated D1/KV runtime dry-run all completed successfully.
- First-pass writing regression, independent Cron wake watchdog, offline CPU profile and fast PR feedback completed successfully on code/test SHA `6cbeed...`. Offline CPU profiling is diagnostic only, not production CPU proof.
- The bounded research kind+lane query correction is in `src/research/d1-research-repository.js`: materialised 2,001-row candidate window and fail-closed overflow. Its fake-D1 adapter was corrected and exact-head tests are covered by the successful source CI.
- The D1 metering boundary was rechecked. The raw `env.DB` passed by `runtime-factory.js` is immediately wrapped inside `createD1HeartbeatRuntime`; the standard scheduled path shares the same meter across preflight and repository access. This corrects the earlier suspected repository-meter bypass.
- Confirmed limitation: metering is post-execution accounting. Underlying `prepare`, `all`, `run`, `first`, `batch` and `exec` operations can execute before any universal SQL cost/admission decision. The universal pre-execution SQL guard remains a hard release blocker. Evidence: `docs/evidence/2026-12-30-d1-metering-boundary-recheck.md` on PR branch.

### Release gates still open
1. Universal D1 SQL pre-execution admission guard, including deny-before-call tests for unbounded/unknown SQL.
2. Separately authorised read-only production D1 job-history count to prove the candidate's 5,000-row fail-closed reader will not hold production.
3. Account-wide Cloudflare Insights completeness: no provider completeness watermark/guarantee has been established; unverified snapshots must continue to fail closed.
4. Required natural production Cron and direct Workflow-step CPU evidence; offline profiling cannot satisfy it.
5. Research/learning production index migration remains unapplied and is not part of PR #1611; assess production size/build cost and obtain separate fresh approval before any migration.

### Safety and next step
No live Cloudflare API call, production D1 query/write/migration, Worker/Workflow/Cron mutation, deployment, manual/synthetic heartbeat, challenge replay or public Moltbook action occurred. Keep PR #1611 draft and unmerged. Continue with offline source-level inventory of every D1 SQL entry point and design a pre-execution policy that can prove boundedness without changing SQL result semantics; add direct deny-before-underlying-call tests. Do not merge/deploy until all hard gates are evidenced. Preserve £0 / Cloudflare Free / Gemma 4 26B and do not touch Barry Onions.

---

## 2026-12-29T22:01:37.366Z UTC — current Rusty work checkpoint: D1 metering candidate + full-day comment acceptance gap

- **Candidate:** PR #1587 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1587), branch fix/rusty-d1-daily-pacing-20261229, exact current head e7b1c2fd15d8e71e8a857f5850f728ce04a9b60a, base a0251e4b5fd3f81ce61e9dc6f7b58449afa17258. PR is open, draft, mergeable, unmerged and undeployed. Its code head is 342c8b0c401acf0fa691cdae645ba9cc9bfd1629; later commits are documentation-only. The code-head Source CI reported 2,602 passed, zero failed; fast feedback, offline verification, offline CPU profile and first-pass writing also passed. Task 4 offline query-cost/scan-bound evidence is still outstanding; do not merge or deploy on metering alone.
- **Latest source audit:** active candidate has five London-time post slots, A at :15/B at :45 (24 wakes each), shared 50/day comment/reply budget, notification sub-cap 15/day and three combined comment actions per heartbeat. Profile 25/25 is pacing opportunity, not a hard publishing cap. The heartbeat engine and research cycle implement the maximum but do not guarantee one eligible community comment per natural heartbeat. Existing 24-hour tests still encode the superseded 30 community + 15 notification workload.
- **Owner workload requirement now recorded in FROZEN-SPECIFICATION.md:** five meaningfully varied original posts/day; one genuine source-grounded community-comment attempt each heartbeat when safe eligible work exists; exact blocker recorded otherwise; maximum three combined comment actions per heartbeat; maximum 50 published comments/replies combined/day across both profiles; notification sub-cap 15/day. Uncertain outcomes remain readback-only and protected from duplicate publication.
- **Next engineering steps:** finish Task 4 query-cost evidence on local/synthetic SQLite only; preserve exact listOpenJobs(500) eligibility, order and uncertain-readback semantics. Then prepare a separate full-day acceptance design/implementation for the comment floor and variation. Do not widen PR #1587 beyond its D1 metering/query-evidence scope without a deliberate scope decision; keep one consolidated runtime candidate and never create a parallel branch.
- **Current safety:** no Cloudflare calls or D1/KV reads/writes/migrations, no synthetic/manual heartbeat or Workflow trigger, no public Moltbook action, no challenge replay, no Worker setting change, no code change or tests run in this checkpoint. Current live Worker state was not rechecked and must not be inferred from old handovers.
- **Source of truth:** Notion Rusty Heartbeat Control Board https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f.

---

## 2026-12-29T02:35:44Z UTC — correction: PR #1571 closed unmerged; no open PRs remain
**Event:** PR #1571 closed at 2026-12-29T02:34:20Z. **Recorded:** 2026-12-29T02:35:44Z UTC.

- The prior 02:34:50Z entry marked PR #1571 open. That status is superseded: GitHub now confirms PR #1571 is **closed, unmerged**, with no merge commit. Its closure note says it was superseded because the release branch advanced during parallel guarded release work; the stale-recovery and notification changes were to be reapplied on the current release head in a clean branch. No code from PR #1571 was merged.
- Latest open-PR readback: **none**. PR #1568 remains the sole merged source-of-truth implementation of continuous safe deployment. PR #1567, #1569 and #1571 are closed unmerged; preserve all original branches and do not delete/rewrite/cherry-pick them.
- Current production release branch last verified at `db65c15728234363601bd357c5492c03abe130cf`; PR #1568 merge remains `b2b9f78a051d4675975350be83665a035e0d9667`. Intervening release-line changes are documentation-only.
- Cloudflare remains Worker v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`; Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8` has 137 complete, 8 errored, zero active/unknown. No production deployment or runtime mutation occurred.
- The continuous-safe-deployment policy from PR #1568 remains active. The next genuine runtime candidate can proceed without waiting for a natural heartbeat solely to obtain a post-deployment CPU sample; all other gates, strict below-11-ms measured CPU, 96/96 history, 90-second idle guard and manual-only rollback remain mandatory.

---

## 2026-12-29T02:34:50Z UTC — correction: PR #1571 is the sole open runtime candidate
**Event:** PR #1571 opened at 2026-12-29T02:32:23Z. **Recorded:** 2026-12-29T02:34:50Z UTC.

- The prior 02:32:56Z correction said no open PRs remained. That statement was already stale: PR #1571 had opened 33 seconds earlier. This entry supersedes only that open-PR status.
- PR #1571: `[Owner-approved release lifecycle] Fix stale recovery and expired reply backlog; retain safe continuous releases`; branch `fix/rusty-safe-release-recovery-20261229-r2`; base `rusty-production-release-20261211` at `db65c15728234363601bd357c5492c03abe130cf`; exact PR head `88926b07b3ec7988eaa481045480e45d604f37f8`. It combines stale-run recovery and expired-notification-reply fixes with the already-merged continuous-safe-release policy.
- As of 2026-12-29T02:34:50Z, no GitHub Actions checks were visible for this exact PR head. It is **OPEN / NOT VALIDATED / NOT MERGED / NOT DEPLOYED**. Do not treat the earlier PR #1569 checks as validation for this different head. Keep it as the sole open runtime candidate; merge only after exact-head Source CI, fast feedback, first-pass writing and offline CPU profile all pass, then use the existing controlled release workflow.
- PR #1568 remains the sole merged source-of-truth implementation for the release policy (merge `b2b9f78a051d4675975350be83665a035e0d9667`). PR #1567 (closed unmerged at 02:25:30Z) and PR #1569 (closed unmerged at 02:28:22Z) remain preserved; neither was merged.
- Current release branch head remains `db65c15728234363601bd357c5492c03abe130cf`; the intervening commits after PR #1568 are documentation-only.
- Cloudflare remains Worker v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`; Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8` has 137 complete, 8 errored, zero active/unknown. No production deployment or runtime mutation occurred.
- PR #1571 can use the new release policy: if zero natural slots are expected after the current active deployment, CPU evidence is pending (null metrics, not PASS) and does not by itself block release. All other gates, 96/96 history, strict measured below-11-ms CPU, 90-second idle guard and manual-only rollback remain mandatory. No need to wait for a natural heartbeat merely to make the candidate eligible.

---

## 2026-12-29T02:32:56Z UTC — correction: production release branch advanced by documentation-only audit commits
**Recorded:** 2026-12-29T02:32:56Z UTC

- The prior 02:29:09Z handover recorded release-branch head `e410794ddb4363430363422f2012df2672736081`. A later read-only branch check found the current head is now `db65c15728234363601bd357c5492c03abe130cf`.
- The intervening commits are documentation-only: parent `20c79c60437104ed2e9bf6587f980b35097935b1` updates `WORK-RESUME-STATE.md`; head `db65c15728234363601bd357c5492c03abe130cf` updates `RELEASE-RUNBOOK.md`. Neither changes runtime source, the release verifier, release workflow, tests or Worker bundle.
- PR #1568 remains the sole merged source-of-truth implementation of the continuous-safe-deployment policy (merge `b2b9f78a051d4675975350be83665a035e0d9667`).
- Duplicate/alternate runtime candidates PR #1567 (closed unmerged at 02:25:30Z, head `552029c5bcfefeedec10ce51c0ad36abec35679a`) and PR #1569 (closed unmerged at 02:28:22Z, head `49fc935424da71caefdc36d05ef2470cbc508233`) remain preserved as original branches; neither was merged. Do not delete, rewrite or cherry-pick them. No open PRs remain.
- Cloudflare still reports Worker v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`. The latest release-branch advance did not trigger a production deployment. No Worker/Workflow/Cron mutation or D1/KV write occurred.
- This correction supersedes only the previously recorded release-branch head and PR-disposition details. The merged policy and all validation results remain unchanged.

---

## 2026-12-29T02:27:53Z UTC — PR #1568 merged; continuous safe deployment policy active
**Recorded:** 2026-12-29T02:31:00Z UTC

- Owner-merged PR #1568, `[Owner-approved release lifecycle] Allow guarded repair-forward releases before the next natural heartbeat`. Exact tested PR head `28d615c08ddf96aab094ce442a7d4f550102888e`; merge commit `b2b9f78a051d4675975350be83665a035e0d9667`. Production release branch `rusty-production-release-20261211`; latest branch head after the release-line audit-only commits `e410794ddb4363430363422f2012df2672736081`.
- Exact PR-head validation: Source CI #52433072655 — 2,566/2,566 tests, targeted 192/192, release approval fixtures 11/11, reproducible build, dry-run upload, exact-SHA proof and isolated runtime checks passed; fast feedback #52433072749 passed; first-pass writing #52433072688 passed; offline CPU profile #52433072683 passed. Offline proof: arithmetic/post 10/10, comment/notification drafts 100/100, zero Cloudflare resource use.
- Merge-head validation: Source CI #52433241762 — 2,566/2,566 tests, targeted 192/192, approval fixtures 11/11, exact-SHA proof, reproducible build and isolated runtime checks passed; first-pass writing #52433241761 passed.
- This is a release-workflow/verifier change, not Worker runtime code. The controlled release workflow intentionally excludes workflow-only maintenance from production push triggers; therefore no production release run or Worker deployment was expected. No manual dispatch or no-op deployment was used. The merged workflow is now the release policy for the next genuine code-affecting push.
- Current Cloudflare readback remains Worker `rusty-moltbook-live` v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, 100% traffic; Cron `15,45 * * * *`. Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8`: 137 complete, 8 errored, zero queued/running/paused/waiting/unknown/rollingBack/terminated. No runtime change.
- **Permanent release decision:** zero expected natural slots after the exact active 100%-traffic deployment are `pending-no-natural-slots-since-active-deployment`, with zero samples, null CPU metrics and null target result (not a CPU PASS). This pending state alone does not block another otherwise-safe repair-forward release. If slots are expected, exact complete Cron/Workflow evidence remains mandatory; missing, duplicate, failed or unexpected evidence blocks. Measured Cron/per-step p95 and maximum must remain strictly below 11 ms; 11.000 ms or higher fails.
- Full 96/96 historical natural Cron requirement, Cloudflare Free/D1 reserves, exact artifact/build, no-write/no-migration rules, exact Workflow inventory/error allowlist, zero active/unknown Workflow instances, 90-second Cron-boundary idle guard, serialized promotion, 100% traffic verification, unchanged Cron and manual-only emergency rollback are unchanged. Natural heartbeat is live verification, not a prerequisite for another safe release.
- No Worker/Workflow/Cron mutation, D1/KV write/migration, manual/synthetic heartbeat, public Moltbook action, challenge replay, secret/model/plan/budget/resource-limit change or automatic rollback occurred.
- No open runtime PRs remain. PR #1568 is merged; its candidate branch is preserved. This follow-up branch contains documentation only and does not alter the production source line.

---

## 2026-12-28T13:48:53.516Z UTC — PR #1552 latest exact-head failure isolated to public-listing proof

- Latest PR #1552 head: `7728cf86eadaac544ba11445c681ec18893147a2`.
- Source CI [52307987893](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52307987893) and fast feedback [52307987887](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52307987887) still fail three regressions. Offline verification [52307988064](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52307988064), first-pass writing [52307987898](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52307987898), and offline CPU profile [52307987832](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52307987832) pass.
- Exact failures: a rendered badge without exact public thread/profile-parent listing was processed; individual-post API visibility without public profile listing was counted as published; API-visible notification reply without exact public thread listing was completed/acknowledged instead of remaining GET-only.
- **Code path diagnosis:** `src/application/community-action-executor.js` returns `visible-unverified` even when `listingConfirmed=false`; `src/application/heartbeat-engine.js` main and readback-only paths still need to require exact post/profile or comment thread/profile-parent listing before emitting `visible-unverified`; `src/worker/research-workflow-instance.js` currently conflates raw API `visible` with exact public listing in report evidence and still maps badge absence to a hold.
- **Decision:** patch the evidence boundary, not weaken the tests. Exact public listing without a badge must count as published with verification metadata unverified; API-visible without exact listing, or a badge without exact listing, must remain uncertain/GET-only and must not be acknowledged or resent. Wrong-comment-ID badges cannot verify another comment. Then rerun all gates on the new exact head.
- PR #1553 remains a checkpoint-only duplicate subset while #1552 is being repaired. No merge, deployment, production write, public POST, challenge replay or quota change.

---

## 2026-12-28T13:45:22.575Z UTC — consolidated PR reconciliation and public-visibility regression diagnosis

- Repository reconciliation found two open PRs against `rusty-production-release-20261211`: #1552 (branch `fix/profile-b-deferred-research-checkpoint-20261228-r1`, head `2edc901534547aa0bbbe9358913596f2f5f9156`, 10 files / 19 commits) and #1553 (branch `fix/deferred-research-checkpoint-20261228-r1`, head `a042bd79ff2e5eaf196317b5eb8176ca2a38692c`, 3 files / 4 commits). #1553 is a subset checkpoint-only candidate; #1552 contains that fix plus the current Notion policy separating publication success from rendered green-badge verification and first-pass-only challenge safeguards. Do not close #1553 until #1552's expanded candidate passes.
- The current Notion live-feed template says public submission and rendered green Verified-badge confirmation are separate checks. Exact public visibility is publication success even if the badge is absent; badge absence alone must not cause a resend. The exact rendered badge remains separate verification/positive-example evidence. This is distinct from an API-only readback that does not prove an exact public listing; that remains GET-only/uncertain.
- PR #1552 exact-head Source CI run 52306632772 and fast feedback run 52306632713 failed four existing assertions that still expected API-visible-but-not-exactly-listed content to be held as if the badge alone were the blocker. First-pass writing run 52306632690 and offline CPU profile run 52306632743 passed; offline verification run 52306632779 passed.
- **Root cause to correct:** `heartbeat-engine.js` currently turns any `available && visible` readback into `visible-unverified`, then `resolvePublicAction` correctly treats `visible-unverified` as published. It must only emit `visible-unverified` when exact public listing evidence exists: posts require the exact public profile/rendered listing; comments require exact public thread listing or profile listing with parent relation. If API-visible but exact listing proof is missing, classify the public readback as unavailable/uncertain and keep GET-only; never resubmit. If exact listing exists but the green badge is absent, count as published while keeping badge verification metadata unverified.
- **Decision:** retain #1552 as the intended consolidated candidate, repair the evidence-classification boundary and update regressions to distinguish exact public visibility from API-only visibility. #1553 remains a duplicate subset until #1552 passes; no PR is closed yet.
- No merge, deployment, production write, manual heartbeat, public POST, challenge replay or quota change.

---

## 2026-12-28T13:36:41.853Z UTC — PR #1552 validation passed; candidate remains unmerged

- **PR:** https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1552
- **Current PR head:** `a249896410f2f81fd8e171c232ddcaa421c31969`. The final commit after tests is a runbook-only validation audit update; runtime and test files are unchanged from the passing code/test head `e3992234bb3867ebeb7fd0895412dc019f287f56`.
- **Exact code/test head checks:** Source CI run 12944 SUCCESS; full offline suite 2,534/2,534, 0 failures. Fast PR feedback run 8520 SUCCESS, 1,110/1,110. First-pass writing run 6339 SUCCESS, 157/157. Offline CPU profile run 3711 SUCCESS, 40 isolated profiles; no production CPU/p95 claim. Production build dry-run, byte-for-byte reproducibility, deployable-asset/archive checks, exact-SHA offline proof, and isolated D1/KV binding dry-runs passed. Offline proof: arithmetic 10/10, post 10/10, comment 100/100, notification-reply 100/100; zero Cloudflare resource use.
- The first full-suite attempt had two test-only assertion failures from using `pendingWork` rather than the report's actual `stillWaiting` field. Corrected only those assertions; the rerun passed all 2,534 tests.
- **Disposition:** PR #1552 is the sole consolidated candidate, open and unmerged. No merge, release marker, controlled release workflow, deployment, production DB/KV change, Cron/Workflow change or public action.
- **Outstanding production issues remain accurately held:** 11:15 Profile A Moltbook `403 geo_blocked` is external and not bypassed; old visible-but-unverified posts have no green badge and remain quarantined/non-retryable; budget-limited discovery/RSS remains deferred by existing caps. The candidate fixes only the proven deferred-checkpoint classification defect.
- **Next:** finish the paired Notion/Canva review report, update the live control board and resume handover, then wait for the user's next instruction on whether to merge/release. Production remains Worker v481 at 100% traffic, Cron `15,45 * * * *`.

---

## 2026-12-28T13:33:58.780Z UTC — user clarified public-visibility acceptance; consolidated candidate scope corrected

- **User's explicit rule:** a post or comment that is publicly visible to the user counts as published even when Moltbook does not show a green Verified badge. A missing badge alone is not a failure, must not trigger a hold/quarantine, and must not cause a resend.
- **Actual target failure:** posts/comments that fail to become public because Rusty cannot solve Moltbook's one-use challenge. On a new challenge, retain two independent source-grounded parses; submit exactly once only when both agree and all local checks/expiry checks pass. If not confidently solvable, abandon that action candidate and continue independent work. No challenge replay, wrong-answer testing, repeated solve loop, queued retry, or alternate challenge submission.
- **Evidence correction for 10:45–13:15:** six natural Workflow instances show zero new public writes and no challenge submission attempts in this interval; therefore this window does not itself prove a challenge-solver failure. The 11:15 Profile A 403 `geo_blocked` is an external read restriction, not a challenge result. Production runtime factory defaults `firstPassOnly=true` and passes it to both challenge solver and handler; first-pass-only production path uses two independent parses and suppresses provider fallback/retry and repair loops. Add explicit regression coverage so this invariant cannot drift.
- **Candidate correction:** continue using the sole consolidated PR #1552, branch `fix/profile-b-deferred-research-checkpoint-20261228-r1`, head `a0fa95cebaeb16267dcfeee23f32b21bb986918a`. Extend it to separate public visibility from optional green-badge evidence: exact public listing/readback means published/completed; green badge remains only a verification fact and eligibility requirement for positive-example capture, not a publication gate. Preserve GET-only recovery for genuinely unavailable/ambiguous visibility and never resubmit uncertain writes.
- **Confirmed research checkpoint fix remains in scope:** deferred-but-durably-checkpointed Profile B discovery/RSS work is not reported as incomplete; independent notifications continue.
- **No production action:** no merge, release, deployment, manual heartbeat, challenge replay, D1/KV write/migration, synthetic activity or Observability query.
- **Next:** update PR #1552 source, tests and runbook only; exact-head full tests and all release gates must pass before any merge/deploy.

---

## 2026-12-28T13:31:53.160Z UTC — exact-head full-suite test assertion failure; correction identified before patch

- PR #1552 exact head `a0fa95cebaeb16267dcfeee23f32b21bb986918a`: targeted research/editorial regressions passed; first-pass writing passed; offline CPU profile passed.
- Full offline suite ran 2,534 tests: 2,532 passed, 2 failed. Both failures were new test assertions at the deferred RSS and discovery tests; each attempted to read `reports[0].pendingWork`, which is not the report schema field. No runtime regression was reported by the test output.
- Read `src/application/heartbeat-reporting.js`: `buildHeartbeatReport` stores the pending-work list as `stillWaiting` (not `pendingWork`). The intended assertion is to check `reports[0].stillWaiting` for the safe budget-deferred wording and exact work-unit ID.
- **Decision:** correct only the two test assertions to the actual report schema; do not change runtime logic or resource/public-action safeguards. Then rerun all exact-head gates on the updated PR head.
- No merge, deployment, production mutation or public action.

---

## 2026-12-28T13:30:46.197Z UTC — single consolidated candidate opened as PR #1552

- Candidate branch: `fix/profile-b-deferred-research-checkpoint-20261228-r1`, targeting `rusty-production-release-20261211`.
- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1552
- Exact PR head: `a0fa95cebaeb16267dcfeee23f32b21bb986918a`; base: `477cd570ab7cd3fef726ff2b5001d549b0f6e572`.
- Changed files: `src/worker/research-workflow-instance.js`, `src/worker/research-workflow-coordinator.js`, `tests/worker/research-workflow-instance.test.js`, and `RELEASE-RUNBOOK.md`. No other candidate PR was opened.
- Validation at this checkpoint: first-pass writing regression passed (run 52305221564). Source CI (52305221434), offline CPU profile (52305221460), and fast PR feedback (52305221471) were still running. Exact-head full offline test suite was in progress.
- Production remains unchanged: Worker v481, version `bd323fbe-0d2c-4c28-88b9-2953f914b311`, 100% traffic; Cron `15,45 * * * *`.
- No merge, release trigger, deployment, production database write, manual heartbeat, public action, challenge replay, or Observability query occurred.
- Next: collect exact-head results for all required checks. If any fail, fix only within PR #1552 and rerun gates on the new exact head. Do not merge/deploy until all gates pass.

---

## 2026-12-28T13:26:55.378Z UTC — resumed six-heartbeat review; decision to create one consolidated candidate

- **Event/recorded time:** 2026-12-28T13:26:55.378Z UTC (GitHub source precision for this decision).
- **Scope:** natural Profile B/A heartbeats 10:45, 11:15, 11:45, 12:15, 12:45 and 13:15 UTC on 2026-12-28; exact Workflow IDs checked read-only.
- **Production baseline:** Worker v481, version `bd323fbe-0d2c-4c28-88b9-2953f914b311`, deployment `46c8434e-106d-4dbb-9dd4-2c9402ecb95c`, 100% traffic; Cron `15,45 * * * *`. Exact release merge SHA `263303a8f7270b3bbbb41fe054c664dac88f55ae`.
- **Confirmed window findings:** stale lease released at 10:45; all six natural Workflow instances completed at the platform level; no public writes in the six runs; later notification pages persisted and cursors committed (10 at 12:15, 5 at 12:45, 10 at 13:15). Profile A 11:15 received Moltbook 403 `geo_blocked`, with no retry or alternate-host fallback. Profile B research had budget-deferred discovery/RSS units at 10:45, 11:45 and 12:45. Old posts remained visible but without the rendered green Verified badge; keep them quarantined and never resend.
- **Confirmed code defect:** `src/worker/research-workflow-instance.js` treats both `incomplete` and `deferred` protected Profile B research outcomes as `protectedResearchIncomplete`. The deferred unit already has a durable checkpoint and its envelope is `phase=complete, workUnit=null`, but the finalizer is told `researchPhaseCheckpointed=false`; the heartbeat is incorrectly finalised as `workflow-research-phase-not-checkpointed`. Regression tests at `tests/worker/research-workflow-instance.test.js` currently encode this incorrect result for deferred RSS and discovery work.
- **Decision:** create exactly one consolidated runtime candidate from the current `rusty-production-release-20261211` branch. Correct the distinction between incomplete work (no durable checkpoint; retain partial completion) and budget-deferred work (durably checkpointed; stop same-wake research, continue independent notifications, and complete heartbeat bookkeeping without marking the deferred task finished). Keep all resource caps, discovery limits, no-retry rules and public verification safeguards unchanged.
- **Not code defects:** the 403 geo block is an external Moltbook access restriction; do not bypass it. Request-budget deferrals are bounded and must remain deferred. Missing green badges are correctly held and must not be resent. No production writes, synthetic runs, challenge replay, Observability query or manual trigger.
- **Last confirmed action:** all six exact Workflow instances and relevant source/tests were inspected; no candidate branch created yet.
- **Next action:** create one branch from the current runtime release line, patch the checkpoint classification and its regression tests, then run exact-head CI/offline checks before opening a single PR. No merge or deployment until all gates pass.

---

# Gemma and handoff archive SHA audit — 2026-12-27T21:52:14Z UTC

Eight older archive records were independently re-read through GitHub after extracting each exact source branch, expected SHA and archive ref from its legacy-format register entry. **8/8 source refs and 8/8 archive refs matched the recorded exact SHA**:

| Original branch | Exact SHA | Archive ref | Result |
|---|---|---|---|
| `fix/rusty-gemma-force-direction-preflight-20261215` | `80bd3cb5238255b173eeee44016b8b1030aeef70` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-force-direction-preflight-20261215-80bd3cb5` | PASS |
| `fix/rusty-gemma-native-input-research-recovery-20261215` | `0148d3961db497fc55cebe024509d340d2e8ca63` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-native-input-research-recovery-20261215-0148d396` | PASS |
| `fix/rusty-gemma-preserve-daily-neuron-cap-20261215` | `b8bb32942de2055a3bed5651a3106d39fc028a47` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-preserve-daily-neuron-cap-20261215-b8bb3294` | PASS |
| `fix/rusty-gemma-score-20261216` | `47f5ee9b8742c4e76f4ba45d609adbbe0296fa8b` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-score-20261216-47f5ee9b` | PASS |
| `fix/rusty-half-point-draft-score-20261216` | `de6cf2993dc3ad15734b86e9e0c71f80f8f9b388` | `archive/recycle-bin/2026-12/branch-fix-rusty-half-point-draft-score-20261216-de6cf299` | PASS |
| `fix/rusty-handoff-final-validation-rebased-20261216` | `1a790a7bbf597618ccf74f481a080b82bf1e1d98` | `archive/recycle-bin/2026-12/branch-fix-rusty-handoff-final-validation-rebased-20261216-1a790a7b` | PASS |
| `fix/rusty-handoff-isolated-job-proof-20261216` | `27055bd39c2088c0e5a8cb8049539f976a1b1813` | `archive/recycle-bin/2026-12/branch-fix-rusty-handoff-isolated-job-proof-20261216-27055bd3` | PASS |
| `fix/rusty-handoff-parity-release-retry-20261216` | `5f44590c2aeca85552865ed3112623c4d7e563bf` | `archive/recycle-bin/2026-12/branch-fix-rusty-handoff-parity-release-retry-20261216-5f44590c` | PASS |

No new archive refs were created in this pass; all eight are existing snapshots and their original branches remain unchanged. This adds eight exact readbacks to the incremental audit, not a claim that every recycle-bin SHA has been re-read. Current protected-original count remains **9**; PR #1503 remains the sole open draft candidate held for the midnight D1 gate. No delete, move, force-update, rewrite, deployment or public Moltbook action.

---

# Current protected-original inventory — 2026-12-27T21:51:24.879Z

The current protected/unarchived total is **9 original branches**. The eight CPU/readback/profile branches listed in the preceding 21:48:49Z correction remain protected. Add `fix/rusty-consolidated-recovery-20261227` at `1caa88be780a97162c29714631a39c8f51cb6418`: its live ref exactly matches this SHA; it is 3 commits ahead of merged PR #1456 head `4d64bd315a159fadead8a04d653ad04a9f34772c` and the unique tail includes the Gemma-model research-cycle test fixture. It is 73 commits ahead of the PR #1503 candidate's ancestry comparison (candidate is 243 commits ahead, branch retains 73 commits not contained); preserve the original until the tail is reviewed or merged. Its existing archive snapshot covers only the merged PR head, not this live tail.

**All 9 current protected refs have live exact-SHA readback:**
- `fix/cloudflare-cpu-history-24h-chunks-20261227` — `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`
- `fix/cloudflare-cron-cpu-window-partition-20261227-v2` — `318da41ff5bd262fd61d1ea854501494ae8a4b37`
- `fix/cloudflare-cron-cpu-window-partition-current-20261227` — `fb5277327f1cd4b4919fdee985d430fd2fda3fcf`
- `fix/cloudflare-cron-cpu-window-partition-retry-20261227` — `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`
- `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` — `70c14dd0a554adba2af7364570ea7e60f085a48c`
- `fix/post-readback-reserve-and-post-diversity-20261227` — `c5fbb7b4fb97047aa5404aa22a7633005d29c80e`
- `fix/exact-cron-observability-window-20261227` — `bbdaf883881ab8a790d99e1d748eeb42417b39ba`
- `fix/profile-b-deferred-discovery-status-20261227-r2` — `0f265dc6909168000d7cf9973105a1962354897b`
- `fix/rusty-consolidated-recovery-20261227` — `1caa88be780a97162c29714631a39c8f51cb6418`

The two previously questioned branches, `fix/profile-a-research-candidate-checkpoint-20261227` and `release/marker-trigger-pr1499-pr1500-20261227`, each still point exactly to their existing archive snapshot SHA (2/2); no unique live tail exists. They are retained as original refs but are not counted as protected/unarchived. The two credential-investigation branches likewise have archive snapshots and originals retained.

This current list supersedes earlier seven- and eight-branch counts. Do not archive these nine until unique work is merged or explicitly resolved. No original refs deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected inventory correction — 2026-12-27T21:49:20Z UTC

The 21:48:20Z eleven-branch count over-included two branches that already have verified exact-SHA archive snapshots. The authoritative current protected/unarchived total is **9 original refs**:

- The **8** branches in the 21:48:49Z correction (including `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`) remain protected; all eight current tips were independently read back and matched their recorded SHAs.
- Add `fix/rusty-consolidated-recovery-20261227` at exact current tip `1caa88be780a97162c29714631a39c8f51cb6418`. It is three commits ahead of merged PR #1456 head `4d64bd315a159fadead8a04d653ad04a9f34772c`; the latest tail commit adds a Gemma-model research-cycle test fixture. The existing archive ref covers only the merged PR head, not this three-commit tail. Keep the live original tip protected pending review.

Do **not** count these as protected/unarchived: `fix/profile-a-research-candidate-checkpoint-20261227` (PR #1461) has a verified archive snapshot at exact SHA `7d52b4053a468d825131eb6d47482f09fd94855c`, with its original ref retained; `release/marker-trigger-pr1499-pr1500-20261227` (PR #1501) likewise has a verified archive snapshot at exact SHA `eb5939fe6771e2894d157ce14f7827e02eb9f4cc`, original retained. The earlier statements describing those two as still protected are superseded by their archive records.

All nine live protected branch tips were independently fetched and matched their exact expected SHAs at 21:47 UTC (9/9 PASS). No archive, deletion, movement, force-update or rewrite of any protected original. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected-branch inventory correction — 2026-12-27T21:48:49.331Z

The later seven-branch review at 21:47:48Z omitted one still-active protected original. The correct total remains **8 protected original branches**. The omitted branch is `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`, exact head `70c14dd0a554adba2af7364570ea7e60f085a48c`. Live comparison shows it is 7 commits ahead / 0 behind merged PR #1476, 2 ahead / 0 behind merged PR #1483, and 2 commits ahead of the current PR #1503 candidate. It therefore has two unique commits not present in the sole release candidate and must remain protected. Its archive ref at the same SHA is a forensic snapshot only, not a retirement decision. Original branch remains unchanged.

The other seven protected branches were rechecked in the 21:47:48Z review and still match their exact recorded SHAs; the targeted-slot branch was independently re-read and also matches. **8/8 live protected heads match.** This entry supersedes the 21:47:48Z statement that seven was the complete protected set. Do not archive any of these eight until their unique work is merged or otherwise explicitly resolved. No refs changed, no originals deleted/moved/force-updated/rewritten, and no production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected branch inventory correction — 2026-12-27T21:48:20Z UTC

The current protected/unarchived inventory is **11 original refs**, not seven or eight. The eight-branch list in the 21:46:52Z correction remains valid, and three additional branches with meaningful unmerged tails or protected release evidence are also retained. All eleven current original branch tips were independently fetched at 21:47 UTC and matched their recorded exact 40-character SHAs (11/11 PASS):

| Protected original branch | Exact current SHA | Why it remains protected |
|---|---|---|
| `fix/cloudflare-cpu-history-24h-chunks-20261227` | `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1` | Unique Source CI, D1 reserve-verifier and CPU-window tests |
| `fix/cloudflare-cron-cpu-window-partition-20261227-v2` | `318da41ff5bd262fd61d1ea854501494ae8a4b37` | Distinct release-gate/runbook and reserve-verifier history |
| `fix/cloudflare-cron-cpu-window-partition-current-20261227` | `fb5277327f1cd4b4919fdee985d430fd2fda3fcf` | Unique decision/release-marker/runbook evidence |
| `fix/cloudflare-cron-cpu-window-partition-retry-20261227` | `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc` | Separate retry implementation and regression history |
| `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` | `70c14dd0a554adba2af7364570ea7e60f085a48c` | Seven commits beyond PR #1476 head and two beyond PR #1483 head; archive at same SHA is only a forensic snapshot |
| `fix/post-readback-reserve-and-post-diversity-20261227` | `c5fbb7b4fb97047aa5404aa22a7633005d29c80e` | Unique scheduling, writing and platform-test work |
| `fix/exact-cron-observability-window-20261227` | `bbdaf883881ab8a790d99e1d748eeb42417b39ba` | Unique D1 reserve-verifier and forensic test work |
| `fix/profile-b-deferred-discovery-status-20261227-r2` | `0f265dc6909168000d7cf9973105a1962354897b` | One unique test commit beyond merged PR #1497 |
| `fix/rusty-consolidated-recovery-20261227` | `1caa88be780a97162c29714631a39c8f51cb6418` | Three commits beyond merged PR #1456; latest is a Gemma-model research-cycle test fixture |
| `fix/profile-a-research-candidate-checkpoint-20261227` | `7d52b4053a468d825131eb6d47482f09fd94855c` | Divergent from current release base; 30 source-only commits remain outside it despite PR #1461's merged flag |
| `release/marker-trigger-pr1499-pr1500-20261227` | `eb5939fe6771e2894d157ce14f7827e02eb9f4cc` | Controlled-release marker; retain until deployment and release evidence is reconciled |

Do not archive these eleven current branch tips yet. Historical PR-head snapshots may already exist, but they do not retire later branch tails or release evidence. Original refs remain unchanged.

Branch count is actively changing during the concurrent archive audit: a full REST pagination pass at 21:45 returned 3,796 refs and zero unregistered names; a 21:47 recheck of the final page showed 99 refs on page 38 and page 39 empty (3,799 total). The archive/original split needs a fresh full recount before publishing a new split. Earlier 3,776/3,783 figures are superseded. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

## 2026-12-27T21:47:48.102Z UTC — seven protected originals re-reviewed against consolidated candidate

Read README.md, BRANCH-AND-PR-STATUS.md, RECYCLE-BIN.md, WORK-RESUME-STATE.md and RELEASE-RUNBOOK.md before review. Independently fetched all seven protected original branch refs: **7/7 current heads still match their registered full SHAs**. Compared each branch against both `rusty-production-release-20261211` and the exact #1503 candidate head `a8342528e35d63c305a106224c3dc1de90bf5ebf`. All seven are divergent and contain work not present in the candidate; the comparison identifies unique source/test or release-verifier changes. Therefore **retain all seven as protected — do not archive yet**:

| Protected original | Current verified SHA | Difference from #1503 candidate |
|---|---|---|
| `fix/cloudflare-cpu-history-24h-chunks-20261227` | `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1` | 5 commits; Source CI, D1 reserve verifier and CPU-window tests |
| `fix/cloudflare-cron-cpu-window-partition-20261227-v2` | `318da41ff5bd262fd61d1ea854501494ae8a4b37` | 5 commits; release marker/runbook, reserve verifier and tests |
| `fix/cloudflare-cron-cpu-window-partition-current-20261227` | `fb5277327f1cd4b4919fdee985d430fd2fda3fcf` | 1 commit; unique decision/release marker/runbook evidence |
| `fix/cloudflare-cron-cpu-window-partition-retry-20261227` | `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc` | 10 commits; distinct retry implementation and tests |
| `fix/post-readback-reserve-and-post-diversity-20261227` | `c5fbb7b4fb97047aa5404aa22a7633005d29c80e` | 9 commits; post scheduling/writing/platform and tests |
| `fix/exact-cron-observability-window-20261227` | `bbdaf883881ab8a790d99e1d748eeb42417b39ba` | 6 commits; D1 reserve verifier and tests; forensic snapshot is not retirement proof |
| `fix/profile-b-deferred-discovery-status-20261227-r2` | `0f265dc6909168000d7cf9973105a1962354897b` | 1 commit beyond merged PR #1497; unique research workflow test |

The open-PR inventory was rechecked: **#1503 remains the sole open PR**, draft, exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, base `rusty-production-release-20261211`. No branch refs changed; no deletion, movement, force-update or rewrite. No production, Cloudflare, D1/KV, deployment or public Moltbook action. The seven originals remain protected pending content-level review or explicit supersession proof.

---

# Protected-branch correction — 2026-12-27T21:46:52.443Z

A live recheck confirms **8 protected original branches**, not 7. The previous 21:19:37Z correction that removed `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` is withdrawn: its live head is `70c14dd0a554adba2af7364570ea7e60f085a48c`; GitHub comparison shows it is **7 commits ahead / 0 behind** merged PR #1476 head `6ef31a58305229643adb32c43afacbb09c2861f3`, and **2 commits ahead / 0 behind** merged PR #1483 head `c785e2b23639c9cd61bc684b30c03a4bc389eaf0`. The existing archive snapshot at the same SHA is a forensic copy only; it does not establish retirement. Keep the original branch protected and unchanged.

All eight live protected branch refs were independently fetched and matched the current protected-list SHAs exactly (8/8 PASS):
- `fix/cloudflare-cpu-history-24h-chunks-20261227` — `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`
- `fix/cloudflare-cron-cpu-window-partition-20261227-v2` — `318da41ff5bd262fd61d1ea854501494ae8a4b37`
- `fix/cloudflare-cron-cpu-window-partition-current-20261227` — `fb5277327f1cd4b4919fdee985d430fd2fda3fcf`
- `fix/cloudflare-cron-cpu-window-partition-retry-20261227` — `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`
- `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` — `70c14dd0a554adba2af7364570ea7e60f085a48c`
- `fix/post-readback-reserve-and-post-diversity-20261227` — `c5fbb7b4fb97047aa5404aa22a7633005d29c80e`
- `fix/exact-cron-observability-window-20261227` — `bbdaf883881ab8a790d99e1d748eeb42417b39ba`
- `fix/profile-b-deferred-discovery-status-20261227-r2` — `0f265dc6909168000d7cf9973105a1962354897b`

The two credential-investigation branches remain preserved by their own exact-SHA snapshots and original refs; they are not in this eight-branch unarchived list. The archive-only policy remains unchanged: never delete, move, force-update or rewrite originals. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Branch hygiene checkpoint — 2026-12-27T21:40:05Z UTC

- Archived and independently verified seven merged PR branches: #1317, #1316, #1313, #1312, #1311, #1306 and #1303. Each archive ref and original source branch read back to the exact merged PR-head SHA (7/7 PASS). All original branches remain unchanged.
- Repository branch refs: **3,783** (previous 3,776 + 7 new verified archive refs). Archive namespace: **2,049** (previous 2,042 + 7). Exact increment from successful create/readback; no full pagination pass in this checkpoint.
- Current protected original branches remain **7**, with exact tips independently checked earlier. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; hold until the 2026-12-28T00:00:00Z D1 reserve gate. PR #1314 and #1304 remain excluded because their branches have unique post-merge commits.
- No original branch deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Branch hygiene checkpoint — 2026-12-27T21:40:05Z UTC

- Archived and independently verified eight merged PR branches: #1345, #1343, #1342, #1340, #1339, #1335, #1321 and #1318. Each archive ref and original source branch read back to the exact merged PR-head SHA (8/8 PASS). All original branches remain unchanged.
- Repository branch refs: **3,776** (previous 3,768 + 8 new verified archive refs). Archive namespace: **2,042** (previous 2,034 + 8). Exact increment from successful create/readback; no full pagination pass in this checkpoint.
- Current protected original branches remain **7**, with exact tips independently checked earlier. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; hold until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

## 2026-12-27T21:39:22Z — additional legacy-format archive SHA checks

Five more older archive records use a multi-line format, so the exact commit SHA is recorded a few lines above rather than on the same line as the archive ref. Each of these five refs was independently fetched through Git's refs endpoint and matched the exact full SHA in its surrounding archive record: `606a6877918eeb4b7f306d798f03a4d9040c6aa7`, `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8`, `1eb252a40041f831876edf2a658320eab28f4bc8`, `9cd47896eb032cc493c0a2d0c1a8f4b9d4a450a6`, and `a152fe2e4a941eb2a48965c7ab8afa43d93e2f5e`. All five PASS. Combined with the previous targeted checks, **19 distinct archive refs have now been independently re-read and matched**. The 114 legacy-format entries are not all audited yet; this five-ref sample does not close that work. No refs changed and no runtime/public actions occurred.

---

# Branch hygiene checkpoint — 2026-12-27T21:37:56Z UTC

- Reconciled seven pre-existing archive refs for merged PRs #1372, #1359, #1358, #1357, #1354, #1352 and #1351. Each archive ref and original source branch independently read back to the exact merged PR head SHA; **7/7 PASS**. No new refs were created in this pass; original branches remain unchanged.
- Repository branch refs remain **3,768**; archive namespace remains **2,034**. These are the prior verified totals plus earlier additions; no full pagination scan was run in this pass.
- Current protected original branches remain **7**, with exact tips previously independently verified. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; keep held until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Archive ref SHA audit — 2026-12-27T21:37:40Z UTC

A fresh read-only verification pass checked 14 distinct recent recycle-bin refs against the exact 40-character SHA recorded in the register. All 14 archive refs independently returned the expected SHA (**14/14 PASS; zero mismatches**). The exact refs and SHAs are listed below.

| Archive ref | Expected and observed SHA | Result |
|---|---|---|
| `archive/recycle-bin/2026-12/branch-fix-exact-cron-observability-window-20261227-v2-03a9c230` | `03a9c23091186e60fdf497157edc2ced044b81e3` | PASS |
| `archive/recycle-bin/2026-12/branch-diagnostics-cloudflare-release-token-20261227-6180f5dd` | `6180f5dd9ad1d3a1de9ced1eae4ebb10f50ba22d` | PASS |
| `archive/recycle-bin/2026-12/branch-diagnostics-cloudflare-release-token-flat-20261227-95733f82` | `95733f823ea4de5bd83d728221f85b9f52d2dfeb` | PASS |
| `archive/recycle-bin/2026-12/branch-fix-targeted-cron-cpu-latest-slot-query-20261227-ddeb8e11` | `ddeb8e1196c8084366bcea2547a98c2f557d214e` | PASS |
| `archive/recycle-bin/2026-12/branch-release-marker-targeted-cpu-slot-recovery-20261227-d356577b` | `d356577bc457870907250f477d609d7aaf03bac1` | PASS |
| `archive/recycle-bin/2026-12/pr-1486-release-marker-targeted-cron-cpu-recovery-20261227-549de6c4` | `549de6c4ebf9653e59bd1d07e4be3f6491dedd4c` | PASS |
| `archive/recycle-bin/2026-12/pr-1476-fix-cloudflare-cron-cpu-partitioned-reads-20261227-6ef31a58` | `6ef31a58305229643adb32c43afacbb09c2861f3` | PASS |
| `archive/recycle-bin/2026-12/pr-1473-fix-cloudflare-scheduled-cpu-history-retry-20261227-bd04a7e3` | `bd04a7e3b0dc51ca669753d1a58f81138aaffd16` | PASS |
| `archive/recycle-bin/2026-12/pr-1466-fix-cloudflare-scheduled-cpu-analytics-query-20261227-ec9ccb7f` | `ec9ccb7fd1202f0ff78d3abb0a4be194267c95af` | PASS |
| `archive/recycle-bin/2026-12/pr-1462-release-marker-profile-a-research-checkpoint-20261227-5fd1e04b` | `5fd1e04bfb0edaff2e17806242e44ff4ff3ac462` | PASS |
| `archive/recycle-bin/2026-12/pr-1460-fix-rusty-finalized-heartbeat-result-state-20261227-fdaef5d7` | `fdaef5d7c67618d06713c8e04c3d2c5019f04f91` | PASS |
| `archive/recycle-bin/2026-12/pr-1459-fix-rusty-preserve-completion-on-readback-deferral-20261227-a640bfb9` | `a640bfb9c33bca1cf45cc52a565ea926d008f1f1` | PASS |
| `archive/recycle-bin/2026-12/branch-fix-cloudflare-cron-cpu-per-window-retry-20261227-932e74bb` | `932e74bb9d62002b5dd10e5ae979c8d29d8257c6` | PASS |
| `archive/recycle-bin/2026-12/pr-1490-fix-targeted-cron-cpu-readback-retry-20261227-ed8170fa` | `ed8170fa0c8d8a72eefee0b25420e85994026f4f` | PASS |

This is a targeted tranche, not a complete audit of all archive refs. The register contains 1,931 distinct archive-ref/SHA mappings in the parsed entries; around 100 additional archive names do not have an SHA mapping on the same line and need separate register reconciliation. The 2,031 archive namespace count is not a claim that every archive ref has had its SHA re-read. No refs were created or changed; no delete, move, force-update, rewrite, production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Merged-PR archive reconciliation — 2026-12-27T21:35:29Z UTC

A second pass over merged PRs #1457 through #1437 found no missing archive refs for the reviewed entries. Existing archive refs were independently read back against exact PR-head SHAs:

| PR | Original branch | Exact PR-head SHA | Archive snapshot verification |
|---|---|---|---|
| #1453 | `fix/rusty-bulk-expire-stale-notifications-20261227` | `a8d6e719b635024088936d5a93f49287957c6165` | PASS — original + archive exact match |
| #1451 | `fix/rusty-profile-check-wake-slot-20261227` | `7a4d1ba848b27846ffe2bc30a53b27a87fb86a0e` | PASS — original + archive exact match |
| #1445 | `fix/rusty-report-evidence-and-notification-cap-20261227` | `735654c147704ab1ba88df8de9625bf7e6f74544` | PASS — original + archive exact match |
| #1443 | `fix/reuse-profile-check-summary-across-public-continuations-20261227` | `70188354c5688289286081b1f712699dd0218492` | PASS — original + archive exact match |
| #1441 | `fix/rusty-deferred-rss-workflow-stop-20261227` | `b7b99575192c5d26ea7e96b229b08ff5d629c7f4` | PASS — original + archive exact match |
| #1440 | `release/rusty-v451-event-id-reconciliation-20261227` | `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8` | PASS — original + archive exact match |
| #1438 | `docs/rusty-public-action-event-key-20261227` | `c97c115559c8eb6212db95eb278038120124773a` | PASS — original + archive exact match |
| #1437 | `fix/rusty-release-allowlist-202612270015-incident` | `c916f920bf0b2368426081e5836f3a437ced27e1` | PASS — original + archive exact match |

Related branch-tail findings:
- PR #1457 exact head `aec14368c4a273732e793ff5b0e628d92053cae7` has an existing archive snapshot at that SHA. Its original branch subsequently advanced to PR #1458 head `ee37bf03f72fef43e3200af2db305cdc7749b103`, which now has its own separately verified archive snapshot. Both historical states are preserved.
- PR #1456's existing archive snapshot matches merged PR head `4d64bd315a159fadead8a04d653ad04a9f34772c`, but the original branch has since advanced to `1caa88be780a97162c29714631a39c8f51cb6418` (three commits ahead; latest commit adds a Gemma-model research-cycle test fixture). Keep that original tail protected; do not archive the moving branch tip without further review.
- PR #1461's source tip remains divergent from current release base (30 source-only commits); PR #1483 retains its two-commit tail; PR #1501 remains a controlled-release marker protected pending release evidence. No archive action taken for these.

No new archive refs were created in this verification. Totals remain **3,771 refs** (2,039 archive, 1,732 original/non-archive). The seven previously protected originals remain protected. Sole open PR remains #1503, draft, exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, held for the midnight D1 reserve gate. No original refs deleted, moved, rewritten or force-updated; no production or public Moltbook actions.

---

# Branch inventory correction — 2026-12-27T21:31:00Z UTC

A full paginated repository branch scan was completed in four consecutive ranges (0–999, 1000–1999, 2000–2999, 3000–3772). **3,773 branch refs total**: **2,031** under `archive/recycle-bin/` and **1,742** original/non-archive refs. Every one of the 3,773 branch names was checked against `RECYCLE-BIN.md`; **zero unregistered names**. The previous 3,765 total was an incomplete earlier inventory and is superseded by this complete scan. This is branch-name/register coverage, not an exact-SHA audit of every archive ref.

Current open PR inventory: 1 open PR(s): #1503 (draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`). #1503 remains the sole draft candidate and is held for the 2026-12-28T00:00:00Z D1 reserve gate. No branch refs changed in this scan; no deletion, move, force-update, rewrite, deployment, production, Cloudflare, D1/KV or public Moltbook action.

---

# Archive verification — 2026-12-27T21:33:00Z UTC

**PR #1458 test-only branch archived successfully.** Original `fix/rusty-public-readback-reserve-preflight-20261227` and new archive ref `archive/recycle-bin/2026-12/pr-1458-fix-rusty-public-readback-reserve-preflight-20261227-ee37bf03` were independently fetched after archive creation. Both resolve to exact SHA `ee37bf03f72fef43e3200af2db305cdc7749b103`. GitHub reports PR #1458 merged, and the source commit is a strict ancestor of current release base `2973b54d8572ef17714c18c74b250a92eaef9c69`; the test-only change is already contained in that history. Original source ref remains unchanged.

This adds one archive ref: current branch inventory is now **3,771 total** = **2,039 archive refs** + **1,732 original/non-archive refs**. The previous complete name reconciliation had zero missing names; this new archive ref is registered here and its exact source/archive SHA is verified. Current protected work remains: seven previously listed branches, PR #1461's 30-commit divergent tail, PR #1483's two-commit tail, and PR #1501's controlled-release marker pending release-evidence reconciliation. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, held for the 2026-12-28T00:00:00Z D1 reserve gate.

No original refs deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, deployment or public Moltbook actions.

---

# Branch hygiene checkpoint — 2026-12-27T21:31:52Z UTC

- Added and independently verified an exact-SHA archive snapshot for merged PR #1461; original branch retained unchanged.
- Repository branch refs: **3,768** (previous verified total 3,767 + 1 new archive ref). Archive namespace: **2,034** (previously 2,033 + 1). The new archive ref is indexed in `RECYCLE-BIN.md`; this is an exact increment from successful create/readback, not a fresh full pagination pass.
- Current protected original branches: **7**, all exact tips verified. The historical eight-branch table remains superseded.
- One open PR only: #1503, DRAFT, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; retain until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No runtime, production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Branch hygiene checkpoint — 2026-12-27T21:25:26Z UTC

- Added and independently verified exact-SHA archive snapshots for merged PRs #1500 and #1498. Both original source branches remain unchanged.
- Repository branch refs: **3,767** (previous complete inventory 3,765 + 2 verified archive refs). Archive namespace: **2,033** (previously 2,031 + 2). The two new archive refs are indexed in `RECYCLE-BIN.md`; this increment is based on successful creation/readback, not a new full pagination pass.
- Current protected original branches: **7**, each exact tip independently verified against the current authoritative table. The historical eight-branch table remains superseded; the targeted-slot branch is archived and not in the protected count.
- One open PR only: #1503, DRAFT, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; retain until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No runtime, production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Complete branch-name inventory — 2026-12-27T21:30:00Z UTC

A full paginated GitHub branch-name inventory was completed using 38 pages (37 full pages of 100 plus a final page of 70? Correction: 37 full pages of 100 plus a final page of 70 gives 3,770 total). The API returned **3,770 branch refs**, comprising **2,038** under `archive/recycle-bin/` and **1,732** original/non-archive refs. Every returned branch name was found in `RECYCLE-BIN.md`: **zero unregistered branch names**. This is a complete name/index reconciliation only; it does not claim every archive ref's commit SHA was independently fetched and verified. The seven protected originals remain separately exact-SHA checked (7/7 at 21:25:26Z). Open PR inventory remains one: #1503, draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, held for the 2026-12-28T00:00:00Z D1 reserve gate.

No branch refs were created or changed in this inventory pass. No original refs deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, deployment or public Moltbook actions. The weekly branch hygiene automation is enabled for Sundays at 19:00 Europe/London from 2027-01-03 and its prompt now derives the archive month dynamically as UTC YYYY-MM.

---

# Branch hygiene verification — 2026-12-27T21:25:26Z UTC

- Re-read the current branch policy, status, recycle register, resume state, README and release runbook before this check.
- Independently fetched all seven currently protected original branch tips listed in the latest authoritative section of `RECYCLE-BIN.md`. **7/7 exact SHA matches** against the register:
  - `fix/cloudflare-cpu-history-24h-chunks-20261227` — `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`
  - `fix/cloudflare-cron-cpu-window-partition-20261227-v2` — `318da41ff5bd262fd61d1ea854501494ae8a4b37`
  - `fix/cloudflare-cron-cpu-window-partition-current-20261227` — `fb5277327f1cd4b4919fdee985d430fd2fda3fcf`
  - `fix/cloudflare-cron-cpu-window-partition-retry-20261227` — `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`
  - `fix/post-readback-reserve-and-post-diversity-20261227` — `c5fbb7b4fb97047aa5404aa22a7633005d29c80e`
  - `fix/exact-cron-observability-window-20261227` — `bbdaf883881ab8a790d99e1d748eeb42417b39ba`
  - `fix/profile-b-deferred-discovery-status-20261227-r2` — `0f265dc6909168000d7cf9973105a1962354897b`
- The older eight-branch table remains as historical evidence and is explicitly superseded by the 21:19:37Z authoritative correction. The omitted eighth branch, `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`, is independently recorded as an exact-SHA archive snapshot; its original ref remains retained but it is not part of the current protected/unarchived count.
- Repository inventory remains 3,765 branch refs; 2,031 archive namespace refs; all branch names indexed (zero missing). The archive count is name/index verified, not a fresh exact-SHA audit of every archived ref.
- Open PR inventory remains one only: #1503, draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; hold for the 2026-12-28T00:00:00Z D1 reserve gate.
- No branch refs were created or changed in this verification. No deletion, move, force-update, rewrite, production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Branch hygiene continuation — 2026-12-27T21:19:37Z UTC

- Repository-wide GitHub branch inventory remains **3,765 refs** (complete paginated inventory; five duplicate page returns were excluded from the unique count in the earlier reconciliation). All branch names are represented in `RECYCLE-BIN.md`: **zero missing names**.
- Current archive namespace `archive/recycle-bin/`: **2,031 refs**, all returned names indexed in `RECYCLE-BIN.md`. This is name/index verification, not a fresh exact-SHA readback of all 2,031 snapshots.
- Current protected original branches: **7**. Four divergent CPU-window alternatives, one post-readback/style-review branch, one exact-observability original branch, and one Profile B post-PR test tail. Their exact SHAs and reasons are in the current protected table in `RECYCLE-BIN.md`. Keep all seven protected.
- Exact-SHA archive checks completed in this continuation: 13 merged PR heads (#1502, #1499, #1495, #1494, #1492, #1490, #1486, #1476, #1473, #1466, #1462, #1460, #1459) each have archive and original refs independently read back to the exact recorded SHA. Two older CPU diagnostic snapshots (#1476 ancestors) were also reconciled against their existing archive/source refs. Two further pre-existing snapshots (targeted latest-slot query and release-marker targeted recovery) were confirmed strict ancestors of merged PR #1476 and read back to exact source/archive SHAs. No original refs changed.
- Closed PR inventory: 1,000 most recent closed PRs inspected; 532 merged. Every merged PR branch name in that result is represented in the recycle-bin register. No unregistered merged-PR branch name found.
- Open PR inventory: **one only**, PR #1503, draft, exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`. Keep protected and do not merge before the 2026-12-28T00:00:00Z D1 reserve gate.
- Weekly Rusty Branch Hygiene automation remains enabled for Sundays at 19:00 Europe/London. Its instructions have now been corrected to calculate the archive folder from the actual UTC year/month at execution time, rather than hardcoding December 2026. Next run: 2027-01-03 19:00 Europe/London.
- No original branch was deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action occurred. Canva remains UNVERIFIED.

---

# Branch cleanup checkpoint — 2026-12-27T21:55:00Z UTC

- Complete repository-wide branch-name search: **3,765 refs** across 37 full pages plus 65 on the final populated page; the next page was empty. Every branch name matched an entry in RECYCLE-BIN.md: **zero missing names**.
- Current protected/unarchived originals: **7** — four divergent CPU alternatives, the post-readback/style-review branch, the exact-cron-observability original branch, and the Profile B post-PR test tail. Exact SHAs and reasons are in RECYCLE-BIN.md.
- Compared all four remaining CPU alternatives directly with merged PR #1476. All four remain divergent (branch-only counts 5, 5, 1 and 10); their workflow, verifier, test or release-evidence changes are not proven merged. Keep them protected.
- The other three protected refs retain distinct work: post-readback/style changes, six-commit exact-observability history, and one substantive Profile B test commit beyond merged PR #1497.
- PR #1493 and the superseded branches proven contained in #1476 now have exact-SHA archive snapshots; #1459/#1460 merged snapshots are indexed. PR #1483's former two-commit tail is also contained in #1476 and archived. Original refs remain unchanged.
- One open PR only: #1503, draft, exact head a8342528e35d63c305a106224c3dc1de90bf5ebf. Do not merge before the 2026-12-28T00:00:00Z D1 reserve gate. Weekly branch hygiene remains scheduled for Sundays at 19:00 Europe/London.
- No original branch was deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action occurred. Canva remains UNVERIFIED.

---

# Branch family checkpoint — 2026-12-27T21:35:00Z UTC

Additional branch families checked: `candidate/` (107 refs), `main-` (90), `release-marker` (23), plus previously checked `feature/`, `release/`, `test/`, `chore/` and `diagnose`. Every returned branch name is represented in RECYCLE-BIN.md; no additional unregistered names were found. Five CPU branches remain explicitly protected/unarchived. PR #1503 remains the sole open draft candidate until midnight D1 gate.

Canva search found dated heartbeat/report copies, not an authoritative reusable master dashboard. The inspected 24 Dec v374 deck and 25 Dec 16:15 deck are historical snapshots; no Canva edit was made. Dashboard remains UNVERIFIED until master identification and evidence reconciliation.

---

# Current branch hygiene — 2026-12-27T21:19:37Z UTC

- Sole open PR: #1503, draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; keep protected until the 2026-12-28 00:00 UTC D1 reserve gate.
- Seven original branches remain protected/unarchived: four divergent CPU alternatives (`fix/cloudflare-cpu-history-24h-chunks-20261227`, `fix/cloudflare-cron-cpu-window-partition-20261227-v2`, `fix/cloudflare-cron-cpu-window-partition-current-20261227`, `fix/cloudflare-cron-cpu-window-partition-retry-20261227`), the post-readback/style-review branch, the exact-cron-observability original branch, and the Profile B post-PR test tail. Exact SHAs and reasons are in `RECYCLE-BIN.md`.
- The PR #1483 branch tail has now been archived at its current tip after proving it was fully contained in merged PR #1476. The two diagnostics branches and other superseded branches also have exact-SHA archive snapshots. All original refs remain unchanged.
- Repository-wide branch-name reconciliation previously found 3,765 refs and zero missing names from the recycle-bin register. This is name/index coverage, not an exact-SHA re-read of every archive ref. Original refs are intentionally retained, so GitHub's total branch count is not reduced.
- Weekly Rusty Branch Hygiene automation is enabled, next scheduled 2027-01-03 19:00 Europe/London. Canva remains UNVERIFIED.
- No production, Cloudflare, D1/KV, deployment, or public Moltbook action occurred during this branch pass.

---

# Branch index reconciliation — 2026-12-27T21:31:00Z UTC

GitHub search enumerated 2,031 `archive/recycle-bin/` refs across 21 pages (20×100 plus 31). Every returned archive ref name is represented in RECYCLE-BIN.md; this is a name/index check, not a fresh exact-SHA readback of all 2,031 refs. The first 100 `fix/` refs are now all represented, including five explicitly protected CPU branches; the remaining 465 fix refs and 374 docs refs were also represented in the checked pages. Other checked first-page categories (feature, release, test, chore, diagnose) were represented. Sole open PR remains #1503, draft and protected until the D1 gate. No original refs deleted, moved, rewritten or force-updated. Continue other branch families and selective exact-SHA audits.

---

# Branch classification correction — 2026-12-27T21:16:47Z UTC

The previously protected `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` branch is now safely archived as an exact snapshot of its current tip `70c14dd0a554adba2af7364570ea7e60f085a48c`. Although it was two commits ahead of merged PR #1483, the complete current tip is a strict ancestor of merged PR #1476 (source→#1476 ahead 0 / behind 7), so those audit corrections are already in merged history. Archive and original ref independently read back to the same SHA. Original branch retained unchanged. It should no longer be counted among the five protected CPU refs; four divergent CPU branches remain protected.

---

# Branch classification correction — 2026-12-27T21:45:00Z UTC

Two branches previously listed as protected are now confirmed superseded and archived as exact-SHA snapshots: `fix/targeted-cron-cpu-latest-slot-query-20261227` (`ddeb8e1196c8084366bcea2547a98c2f557d214e`) and `release-marker/targeted-cpu-slot-recovery-20261227` (`d356577bc457870907250f477d609d7aaf03bac1`). Both are strict ancestors of merged PR #1476; their archive and original refs independently read back to the same SHA. Original refs retained. The two diagnostic/credential-investigation branches remain protected despite ancestry because diagnostics/evidence are protected by policy. See `RECYCLE-BIN.md` for exact archive refs and evidence.

---

# Archive reconciliation — 2026-12-27T21:16:47Z UTC

Four branches previously listed among the 13 protected refs are now archived as exact-SHA snapshots because each is fully contained in merged PR #1476: `diagnostics/cloudflare-release-token-20261227`, `diagnostics-cloudflare-release-token-20261227`, `fix/targeted-cron-cpu-latest-slot-query-20261227`, and `release-marker/targeted-cpu-slot-recovery-20261227`. Source→#1476 comparisons were ahead 0 / behind 34, 37, 34 and 9. Each archive and original ref independently read back to the exact expected SHA. Original refs remain unchanged. See `RECYCLE-BIN.md` section 21:16:47Z. These four should no longer be counted as protected/unarchived; the five CPU branches in the 21:27 classification remain protected.

---

# Branch classification checkpoint — 2026-12-27T21:27:00Z UTC

Five CPU-related refs remain explicitly protected and unarchived: `fix/cloudflare-cpu-history-24h-chunks-20261227` (`2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`), `fix/cloudflare-cron-cpu-window-partition-20261227-v2` (`318da41ff5bd262fd61d1ea854501494ae8a4b37`), `fix/cloudflare-cron-cpu-window-partition-current-20261227` (`fb5277327f1cd4b4919fdee985d430fd2fda3fcf`), `fix/cloudflare-cron-cpu-window-partition-retry-20261227` (`6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`), and `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` (`70c14dd0a554adba2af7364570ea7e60f085a48c`). The first four contain divergent implementation, test, or release-evidence work not proven merged; the last has two later audit commits beyond PR #1483's merged head. All five remain untouched pending reconciliation.

---

# Protected branch divergence check — 2026-12-27T21:24:00Z UTC

The eight protected refs listed in the 21:22Z inventory were compared with current release head `2973b54d8572ef17714c18c74b250a92eaef9c69`. All eight are diverged and contain branch-only commits not in current release (branch-only counts range 1–10). This confirms they must not be archived or rewritten until each unique commit is reconciled and its evidence/tests are preserved. Detailed ahead/behind values are in RECYCLE-BIN.md. No refs changed.

---

# Correction — 2026-12-27T21:14:51Z UTC

The 21:22 prefix-scan note below is superseded for two branches: `fix/cloudflare-cron-cpu-per-window-retry-20261227` and `fix/exact-cron-observability-window-20261227-v2` were confirmed to be strict ancestors of merged PR #1476 and their existing exact-SHA archive refs were independently read back against the original source refs. They are now indexed as verified historical snapshots in `RECYCLE-BIN.md`. They should no longer be counted among the eight protected/unarchived refs. The other six listed branches remain protected, along with the separate PR #1483 branch tail. No original refs changed.

---

# Branch prefix inventory — 2026-12-27T21:22:00Z UTC

- Prefix scan traversed 565 `fix/` refs and 374 `docs/` refs; also scanned returned `release/`, `test/`, `evidence/`, `diagnose-`, `feature/`, `chore/`, `perf/`, `refactor/`, `hotfix/` and `bugfix/` result sets. All recycle-register matches were reconciled.
- Eight unregistered refs are deliberately protected, not archived: `fix/cloudflare-cpu-history-24h-chunks-20261227` (Source CI regression paths); `fix/cloudflare-cron-cpu-per-window-retry-20261227` (release-marker evidence); `fix/cloudflare-cron-cpu-window-partition-20261227-v2` (runbook evidence); `fix/cloudflare-cron-cpu-window-partition-current-20261227` (decision/release/runbook evidence); `fix/cloudflare-cron-cpu-window-partition-retry-20261227` (decision/test evidence); `fix/exact-cron-observability-window-20261227-v2` (protected read-budget test); `fix/post-readback-reserve-and-post-diversity-20261227` (unreviewed post-style-rotation test); `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` (PR #1483 merged head plus two unique audit corrections).
- Exact SHAs and protection reasons are recorded in `RECYCLE-BIN.md` under the 21:22Z section. No source refs changed.
- PR #1503 remains sole open draft candidate. PR #1497 follow-up remains protected. No runtime/Cloudflare/D1/KV/deployment/public Moltbook action. Canva UNVERIFIED.

---

# Branch hygiene checkpoint — 2026-12-27T21:23:00Z UTC

- One open PR: #1503, draft consolidated release candidate; exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; remains protected until midnight D1 gate.
- Since the previous checkpoint, 13 merged PR branches and two superseded CPU evidence branches have been archived as exact-SHA snapshots; every archive and source ref independently read back to the expected SHA. Original refs retained.
- PR #1497 has a substantive one-commit test follow-up beyond its merged PR head; keep protected. PR #1483 branch has additional unique evidence/marker commits beyond its merged PR head; keep protected.
- Four other divergent CPU candidate branches and one CPU branch with an extra unique commit remain unclassified/protected; do not archive until their unique changes are reconciled.
- No original refs deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, Workflow or public Moltbook actions. Canva remains UNVERIFIED.

---

# Branch hygiene update — 2026-12-27T21:18:30Z UTC

- PR #1493 was closed unmerged as superseded; its protected-workflow edit was rejected by the source-CI guard and no secret was created or changed. Source branch compared identical to PR head. Exact archive snapshot created and both archive/original refs read back to expected SHA `ed952e725b6b13c6f127389cf5aaeb5721ab8eb6`. Original ref retained; no workflow bypass or secret action.
- Recent merged PR inventory (last 100) now has no unarchived merged branches except #1483, deliberately protected for its two unique audit/evidence commits. Recent closed-unmerged inventory has no unarchived branches: PR #1496 is already recorded as superseded in the recycle register, and PR #1493 has now been archived.
- #1503 remains the sole open draft candidate and protected. #1497 substantive follow-up branch remains protected. #1483 evidence tail remains protected. Canva UNVERIFIED.

---

# Branch hygiene — 2026-12-27T21:16:30Z UTC

- Thirteen merged PR branches (#1502, #1499, #1495, #1494, #1492, #1490, #1486, #1476, #1473, #1466, #1462, #1460, #1459) now have archive-only refs at exact merged PR-head SHAs. Every archive and original source ref was independently read back and matched. Register: `RECYCLE-BIN.md`, section 21:16:30Z.
- Protected exceptions: PR #1503 sole open draft release candidate; PR #1497 branch has one substantive commit after its merged PR head (retain for review); PR #1483 branch has two unique decision-log/release-marker evidence corrections after its merged head (retain as evidence). Neither is archived as obsolete.
- PR #1501's marker branch archive remains verified. PR #1497's historical PR-head snapshot remains quarantined as historical-only, not a complete branch archive.
- Original branch refs remain unchanged. No delete/move/force-update/rewrite. No production, Cloudflare, D1/KV, deployment or public Moltbook action. Canva remains UNVERIFIED.

---

# Branch classification correction — 2026-12-27T21:12:00Z UTC

PR #1497 merged at its tested head `f7d4785fd6e5148c70647a18c2550373b8220d04`. Its original branch is one commit ahead at `0f265dc6909168000d7cf9973105a1962354897b`; GitHub compare confirms ahead_by=1, behind_by=0. The additional commit, “Exercise Profile B deferral after all seven protected sources”, contains substantive runtime-fixture and regression-test changes in `tests/worker/research-workflow-instance.test.js`. It is not obsolete. Protect the original branch pending lifecycle/owner review. The archive ref points only to the historical merged PR head and is not a complete branch archive. No refs changed.

---

# Current branch hygiene checkpoint — 2026-12-27T21:07:12Z UTC

- Open PR inventory remains one: #1503, DRAFT and protected as the sole consolidated release candidate; do not merge before the 2026-12-28 00:00 UTC D1 reserve gate.
- PR #1501 merged marker branch archived as exact-SHA snapshot. Archive and original source ref both independently resolve to PR-head SHA `eb5939fe6771e2894d157ce14f7827e02eb9f4cc`. Original ref retained.
- PR #1497 snapshot is **UNVERIFIED / QUARANTINED**: snapshot points to PR-head SHA `f7d4785fd6e5148c70647a18c2550373b8220d04`, but current original branch points to `0f265dc6909168000d7cf9973105a1962354897b`. Do not count it as a certified archive until discrepancy is explained. No original ref changed.
- Weekly Rusty Branch Hygiene automation is enabled, next scheduled 2027-01-03 19:00 Europe/London. Saved prompt uses dynamic `archive/recycle-bin/YYYY-MM` paths.
- Several thousand refs remain because original refs are intentionally retained. No permanent deletion, movement, force-update or rewrite is authorised.
- No runtime, Cloudflare, D1/KV, deployment or public Moltbook action occurred during this branch review. Canva remains UNVERIFIED.

---

## 2026-12-27T17:05:00Z UTC — single consolidated candidate green; midnight D1 gate pending

- Sole open PR: #1503, DRAFT, mergeable, 14 changed files. Head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; base `2973b54d8572ef17714c18c74b250a92eaef9c69`. Earlier handover wording calling it marker-only is superseded.
- It consolidates the first-pass-only writer and challenge solver, terminal failure handling, stale unsubmitted comment-job expiry, correct shared-capacity accounting that ignores historical held/deferred/recovery backlog, notification-side historical queue-scan removal, and uncertain-action GET-only recovery. Scheduler-priority and release-checker fixes are already in the release base.
- Exact-head checks all PASS: Source CI 2,514/2,514; fast feedback 2,514/2,514; first-pass writing 154/154; offline verification PASS; offline CPU/component profile PASS (40 profiles).
- D1 read-only Insights at 17:05Z: 3,926,410 reads / 10,006 writes / 10,850 queries. Hard headroom 1,073,590 reads / 89,994 writes. Protected ceilings 3.75m reads / 75k writes: reads 176,410 over, writes 64,994 below. Reserve breach, not hard quota exhaustion.
- Do not merge before 2026-12-28T00:00:00Z. At/after reset, refresh account-wide D1 usage; require reads <3.75m and writes <75k, then recheck exact PR/head/base/owner/sole-open-candidate guards and use only the controlled release workflow. Any failed release gate leaves v477 unchanged.
- D1 efficiency is partial: notification-side historical queue scan removed; heartbeat open-job refresh retained because cache optimization could miss late public intents/readback reservations. Narrow indexed query is a later offline investigation.
- Production remains v477 / 100%. No upload, staging, Workflow activation, D1/KV write, migration, manual heartbeat, challenge replay or public Moltbook action occurred. Canva remains UNVERIFIED.

---

# Work Resume State

## 2026-12-27T13:58:30Z UTC — v477 remains live; release held for D1 daily reset

### Production
- Worker `rusty-moltbook-live` v477, version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`, deployment `860d7ebc-b6ee-4230-a460-e0d955924132`, 100% traffic. Workflow `rusty-research-workflow` version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged.
- No new Worker upload, staging, Workflow activation or traffic promotion occurred in the failed controlled release attempts.
