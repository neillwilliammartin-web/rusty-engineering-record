## 2027-01-01T01:33:00Z — exact-head validation; release remains held

- Sole open PR #1675, draft/unmerged, exact head `dbcfb72c435988d2067659f695aed40aa45645fd`.
- Exact-head checks: 5/5 passed; Source CI 3,054 passed, 0 failed.
- Ordinary-comment producer and AI budget mapping are offline-tested. Global-feed posts need a valid timestamp within 72 hours; community posts remain thread participation.
- Read-only D1-to-DO community reservation seed adapter passes bounded/settled/unresolved validation tests; no live binding or seed.
- DO notification inbox persistence/replay and atomic page-cursor/scan-cursor commit pass against the DO state-machine repository; full D1-independent sync/reply/ack remains incomplete.
- Report preservation, full-instance late-failure, 48-slot actual entrypoint/PostHog, 2,208 worst-case accounting and settlement same-identity replay pass.
- Still blocked: complete stale-D1 public activity, live DO integration and measured account-wide capacity, stale-D1 AI reservation authority, full AI workload proof, and rendered public acceptance.
- No merge, deployment, production D1/KV write/migration, synthetic heartbeat or public Moltbook action.
- Work list and department scorecard: [current handover](CURRENT-HANDOVER-2027-01-01-0133.md).

---

## 2027-01-01T01:31:20Z — candidate validation and release blockers

- Sole open PR #1675, draft/unmerged, exact head `dbcfb72c435988d2067659f695aed40aa45645fd`.
- Exact-head checks: 5/5 passed; full offline suite and targeted ordinary-comment/research regressions green.
- Normal-D1 global-feed ordinary-comment producer is implemented and tested. Fresh global posts become ordinary-comment jobs; community posts remain thread-participation jobs; saved jobs reconcile without redrafting. D1 candidate history/skip logic includes `comment-queued`.
- Ordinary-comment source GETs are skipped when the shared daily cap or profile pacing already holds the action; source verification remains before intent persistence/submission.
- Saved-report overwrite regression, 48-slot entrypoint/PostHog accounting and settlement identity replay tests pass.
- Release blockers remain: full D1-independent stale-D1 activity, live DO reservation/control-plane integration and account-wide capacity evidence, stale-D1 AI reservation authority and full AI workload proof.
- No merge, deployment, production D1/KV write/migration, synthetic heartbeat or public Moltbook action.
- Work list and department scorecard: [current handover](CURRENT-HANDOVER-2027-01-01-0131.md).

---
## 2027-01-01T01:32:00Z — DO notification storage/cursor proof; release still held

- Sole open PR: #1675, draft/unmerged, exact head `dbcfb72c435988d2067659f695aed40aa45645fd`.
- Exact-head checks: 5/5 passed; Source CI 3,054 passed, 0 failed.
- Ordinary-comment producer now creates deterministic jobs from fresh global-feed/search posts; community submolt posts remain thread-participation. Global posts without fresh timestamps are dropped. AI proof, editorial review, source identity, candidate recovery and D1 history/cursor lifecycle are covered by offline tests.
- DO state-machine notification repository integration now proves inbox event persistence, idempotent replay and atomic page-cursor/scan-cursor commit. Full D1-independent notification sync, AI drafting/reservation, reply submission and acknowledgement remain incomplete.
- Report overwrite/full-instance regression, 48-slot actual entrypoint/PostHog accounting, 2,208-step worst-case/mixed-path accounting and settlement same-identity replay proof passed.
- Still blocked: complete stale-D1 public activity, live DO reservation/control-plane integration and measured account-wide capacity, stale-D1 AI reservation authority, full AI workload proof, rendered public acceptance of ordinary-comment posts.
- No merge, deployment, production D1/KV write/migration, synthetic heartbeat or public Moltbook action.
- Work list and department scorecard: see [current handover](CURRENT-HANDOVER-2027-01-01-0132.md).

---
## 2027-01-01T01:25:00Z — ordinary-comment producer implemented; release still held

- Sole open PR: #1675, draft/unmerged, exact head `002a4038f0c58ed3c285d8bb8fb0ceb9ee3adfc8`.
- Exact-head checks: 5/5 passed; Source CI 3,050 passed, 0 failed.
- A real ordinary-comment producer now creates deterministic jobs from fresh global-feed/search posts; submolt/community posts remain thread-participation. Global posts without fresh timestamps are dropped. AI proof, editorial review, source identity, candidate recovery and D1 history/cursor lifecycle are covered by offline tests.
- Report overwrite/full-instance regression, 48-slot actual entrypoint/PostHog accounting, 2,208-step worst-case/mixed-path accounting and settlement same-identity replay proof passed.
- Still blocked: complete stale-D1 public activity, live DO reservation/control-plane integration and measured account-wide capacity, stale-D1 AI reservation authority, full AI workload proof, rendered public acceptance of ordinary-comment posts.
- No merge, deployment, production D1/KV write/migration, synthetic heartbeat or public Moltbook action.
- Work list and department scorecard: see [current handover](CURRENT-HANDOVER-2027-01-01-0125.md).

---
## 2027-01-01T01:12:01Z — candidate validation and remaining release blockers

- Sole open PR: #1675, draft/unmerged, exact head `cdeae3a1454f1e8977044695873165c4fbc9ecc4`.
- Exact-head checks: 5/5 passed; Source CI 3,046 passed, 0 failed.
- Report overwrite protection and full-instance late-failure regression passed.
- 48-slot actual entrypoint/PostHog workload test passed; separate worst-case accounting harness proves 2,208 steps/day (45 + 1 per slot ×48), with 42-step headroom and mixed status-only/failure coverage.
- Settlement catch-path reuses the exact durable identity; it is not a distinct retry. Unresolved settlement remains fail-closed.
- Full AI workload remains unproven because 35 ordinary comments in the 48-slot workload use prewritten text.
- Release blockers remain: full stale-D1 activity lane, live DO reservation/control-plane integration and measured capacity, production ordinary-comment producer, stale-D1 AI reservation authority.
- No merge, deployment, production D1/KV write/migration, synthetic heartbeat or public Moltbook action.
- Work list and department scorecard: see [current handover](CURRENT-HANDOVER-2027-01-01-0112.md).

---
## 2027-01-01T01:05:27Z — current candidate and validation status

- Sole open PR: #1675, draft/unmerged, exact head `786fc07ebc9c221760aee174c8f568378184301a`.
- Exact-head checks: 5/5 passed (Source CI, fast PR feedback, offline CPU profile, offline verification regression, first-pass writing regression).
- Current report-persistence source guard only accepts the `report` / `budget-hold-report` durable step phases with matching heartbeat ID and valid status.
- Full-instance late-failure regression is still missing; do not call the overwrite fix complete.
- Workflow accounting: 2,064/day is successful-path test evidence; 2,208/day is a design/admission ceiling, not a worst-case entrypoint integration proof.
- Release blockers remain: full stale-D1 activity lane, production DO integration and measured capacity, AI reservation authority, real ordinary-comment producer and complete workflow workload proof.
- No merge, deployment, production D1/KV write/migration, synthetic heartbeat or public Moltbook action.
- Work list and department scorecard: see [current handover](CURRENT-HANDOVER-2027-01-01-0105.md).

---
## 2026-12-31T09:36:00Z UTC — current production and workspace checkpoint

- Production release branch `rusty-production-release-20261211`: `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`.
- Main documentation branch at the archive-register update: `ce16bb4a0781b9cfc6e186afe7dcee80c6e55adc`.
- Worker `rusty-moltbook-live`: version `ed286880-b8d2-4d7a-8f2b-93a936b0f16a`, deployment `1368d8ed-5b5f-4397-81c9-4e6cde0c67ff`, 100% traffic; deployment created 09:31:05.784909Z. Cron `15,45 * * * *` unchanged.
- Controlled release run 52939753299 succeeded. Deployment success does not prove natural heartbeat/public activity acceptance.
- Open PR inventory read at 09:36:00.036Z: zero.
- Three merged branch refs archived at exact verified SHAs: #1668 `87e623e3812ef08cfb7b2138aee62984dbe565ff`; #1670 `de9778b3e99cd50b9bebb9f40155eeb22cc57960`; #1672 `165d51a67504b4c7b690b0ed9a405c9b2798ab4d`. Original refs retained.
- Recycle-bin register update commit: `ce16bb4a0781b9cfc6e186afe7dcee80c6e55adc`.
- No runtime, production, D1/KV, Worker/Workflow, Cron or public Moltbook action during housekeeping.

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

## 2026-12-29T22:13:50.536Z UTC — D1 candidate prompt-version mismatch fixed

- Found D1 selector hard-coded v5 while shared policy current version is v6; retry eligibility was inverted for writing-quality-rejected candidates.
- Fixed selector to bind shared `INITIAL_DISCUSSION_PROMPT_VERSION`; added SQLite/D1-adapter regression for v5 retry vs v6 terminal and updated the existing SQL parameter assertion.
- Evidence: docs/evidence/2026-12-29-d1-candidate-prompt-version-alignment.md; latest PR head 8ba1f9d47538c6837b5cbdf55c6832208bfab573; read-back verified.
- Code commit fdbfc9ff3693dbadcefc1ce41ea9f5480f21d860 passed targeted research/editorial tests, full offline suite, exact-commit proof, reproducible production build dry-runs and isolated builds. Offline verification, first-pass writing and candidate CPU profile passed. Fast PR feedback rerun queued after evidence-only commit.
- No Cloudflare/D1/KV production calls, Worker/Workflow actions, Moltbook activity or deployment. PR #1587 remains open/draft/unmerged/undeployed.

---

## 2026-12-29T22:10:40.206Z UTC — Candidate ordering-index adversarial benchmark

- PR #1587 head: 471177a95ed2867b3e028d0347dde9434ee6870d. Evidence file: docs/evidence/2026-12-29-discussion-candidate-order-index-adversarial-benchmark.md; read-back verified.
- Local synthetic SQLite 3.46.1, exact candidate SQL. Expression ordering index improved an eligible-heavy fixture (0.750 ms vs 390.748 ms median) but was slower with 59,999 high-score ineligible rows (684.941 ms vs 437.133 ms). Same selected record in both fixtures.
- Ordering index does not bound rows examined; LIMIT 12 bounds returned rows only. No index, forced plan or early cap adopted. Candidate 72-hour scan remains a known gap; durable eligibility projection would need separate design/migration review.
- No runtime/schema/release changes or Cloudflare/D1/production/Moltbook activity. PR #1587 remains open/draft/unmerged/undeployed; no CI result claimed.

---

## 2026-12-29T22:08:49.534Z UTC — Workflow query-call-path audit added; no runtime changes

- PR #1587 head: f221ed32c74469ff7a74ebe5a8b82364722d7890. Evidence: docs/evidence/2026-12-29-research-workflow-query-call-path-audit.md; read-back verified.
- Workflow source/tests confirm selection refresh after completed units is intentional to observe durable record updates, discovery-created candidates, refreshed RSS cursor and consumed thread-read budget. No refresh removed.
- Existing tests cover continuation semantics and research query index plans. Candidate 72-hour indexed range still has no hard row-count ceiling; no safe cap proven.
- PR #1587 remains open/draft/unmerged/undeployed. Documentation-only commit; no CI result claimed. No live D1 rows_read evidence or production activity.

---

## 2026-12-29T22:07:21.698Z UTC — research query scan-bound evidence added; no runtime changes

- PR #1587 branch head: c7349dae24bc53686585fd2798629abfa47ac00d. New docs-only evidence: docs/evidence/2026-12-29-research-query-scan-bound-review.md; file read-back verified.
- Offline synthetic SQLite EXPLAIN confirms the composite research index serves bounded recent joined-conversation and four discovery-history windows, plus the indexed 72-hour discussion-candidate range.
- Remaining query-cost gap: the 72-hour candidate range has no hard row-count ceiling; LIMIT 12 caps returned candidates only. No rewrite made because early limiting may change candidate selection.
- PR #1587 remains open/draft/unmerged/undeployed. Task 4 remains partial; no live D1 rows_read or daily governor claim. Documentation-only commit; no CI result claimed.
- No runtime/schema/migration/production configuration, Cloudflare resources or public Moltbook activity changed.

---

## 2026-12-29T22:05:35.375Z UTC — PR #1587 query-cost evidence added; no runtime changes

- PR #1587 branch head is now e6495483baab39b7db91226796150c510fac8772. This is a documentation-only commit adding docs/evidence/2026-12-29-list-open-jobs-query-cost.md.
- Offline synthetic SQLite investigation of listOpenJobs(500) is recorded in that file. Two differential rewrites matched result order but were materially more expensive, so the original query and indexes were retained.
- This closes only the listOpenJobs offline query-cost investigation. Task 4 remains open for other high-frequency research/heartbeat query paths and exact-head release checks. Live D1 rows_read remains unknown because PR #1587 is not deployed.
- PR #1587 remains open, draft, unmerged and undeployed. No test run was triggered or claimed for the documentation-only commit.
- No runtime code/migration, production configuration, Cloudflare resource or public Moltbook action changed.

---

## 2026-12-29T22:02:11.690Z UTC — current engineering snapshot: D1 metering candidate and workload requirements reconciled

- Canonical owner workload now supersedes the older 30+15/45-total comment spec: five varied original posts per day; 48 natural :15/:45 heartbeats; one genuine source-grounded community-comment attempt in each heartbeat when safe eligible work exists; precise blocker otherwise; max three combined comment actions per heartbeat; max 50 published comments/replies combined per UTC day across both profiles; notification replies max 15/day. Profile A/B 25/25 is a pacing target, not a hard per-profile publishing cap.
- Current code candidate: PR #1587, branch fix/rusty-d1-daily-pacing-20261229, head e7b1c2fd15d8e71e8a857f5850f728ce04a9b60a; open, draft, mergeable, unmerged and undeployed. Metering code head 342c8b0c401acf0fa691cdae645ba9cc9bfd1629 passed 2,602 tests; later branch commits are documentation-only.
- PR #1587 is Phase 1 D1 measurement groundwork, not the daily governor. Task 4 offline SQLite query-cost/scan-bound evidence remains outstanding. Do not merge/deploy until its scoped evidence and all exact-head release gates pass.
- Source audit found the current heartbeat engine enforces the shared three-action maximum and 50/day ceiling but does not reserve/guarantee the first eligible community-comment attempt each heartbeat. Both 24-hour replay tests still encode the superseded 30 ordinary + 15 notification workload. Full-day acceptance needs redesign.
- Main documentation reconciled at 2026-12-29T22:02:11.690Z: FROZEN-SPECIFICATION.md, DECISION-LOG.md and WORK-RESUME-STATE.md. Notion Rusty Heartbeat Control Board updated with source findings and test plan.
- Safety: no production state rechecked in this continuation; no Cloudflare calls, D1/KV operations, code changes, test execution, public Moltbook actions, merge or deployment. Do not infer current live Worker version from older handovers.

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

# Protected-branch inventory correction — 2026-12-27T21:48:49.331Z

The later seven-branch review at 21:47:48Z omitted one still-active protected original. The correct total remains **8 protected original branches**. The omitted branch is `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`, exact head `70c14dd0a554adba2af7364570ea7e60f085a48c`. Live comparison shows it is 7 commits ahead / 0 behind merged PR #1476, 2 ahead / 0 behind merged PR #1483, and 2 commits ahead of the current PR #1503 candidate. It therefore has two unique commits not present in the sole release candidate and must remain protected. Its archive ref at the same SHA is a forensic snapshot only, not a retirement decision. Original branch remains unchanged.

The other seven protected branches were rechecked in the 21:47:48Z review and still match their exact recorded SHAs; the targeted-slot branch was independently re-read and also matches. **8/8 live protected heads match.** This entry supersedes the 21:47:48Z statement that seven was the complete protected set. Do not archive any of these eight until their unique work is merged or otherwise explicitly resolved. No refs changed, no originals deleted/moved/force-updated/rewritten, and no production, Cloudflare, D1/KV, deployment or public Moltbook action.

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

## 2026-12-27T17:05:00Z UTC — PR #1503 consolidation confirmed; midnight release preparation

- Current candidate: PR #1503, branch `release/after-d1-reset-20261228`, DRAFT/open/unmerged/mergeable; exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, base `2973b54d8572ef17714c18c74b250a92eaef9c69`, 14 changed files. This supersedes earlier 14:12 handover wording that called #1503 marker-only.
- The single candidate contains the runtime and regression changes for first-pass-only public writing, terminal handling of failed editorial drafts, one-pass challenge solving with ambiguous/failed candidates skipped, stale unsubmitted comment-job expiry in bounded batches, correct daily capacity accounting that excludes old held/deferred/recovery backlog, notification drafting without historical open-queue capacity scans, and GET-only recovery for uncertain public actions. Existing scheduler-priority and release-checker fixes are already in the release base.
- Exact current-head CI is green: Source CI 2,514/2,514; fast feedback 2,514/2,514; first-pass writing 154/154; offline verification PASS; offline CPU/component profile PASS (40 profiles). Offline checks do not prove live Moltbook success.
- D1 efficiency remains a partial follow-up: the notification-side historical open-queue scan is removed. The separate heartbeat open-job refresh remains because a previous once-per-heartbeat cache optimization could miss late-arriving public-intent/readback reservations. Do not reintroduce that optimization or weaken safety; a narrower indexed reservation/readback query needs separate offline design and tests.
- Fresh read-only D1 Insights at 17:05Z: `rusty-balls-v1-live` 3,926,410 reads / 10,006 writes / 10,850 queries. Hard headroom: 1,073,590 reads / 89,994 writes. Protected working ceilings: 3.75m reads / 75k writes; reads exceed the working ceiling by 176,410, writes remain 64,994 below. This is not hard-quota exhaustion.
- Hold merge until after 2026-12-28T00:00:00Z. Re-read account-wide D1 usage after reset; require reads <3.75m and writes <75k. Then recheck exact PR/head/base/owner/only-open-candidate guards and let the normal controlled release workflow run. Any failed natural Cron, D1 reserve, exact artifact, no-write/migration, Workflow/binding, staging or final bundle/100% traffic gate stops before promotion.
- Production remains Worker v477 / 100% traffic. No production upload, staging, Workflow activation, D1/KV write, migration, manual heartbeat, challenge replay or public Moltbook action was performed in this review. Canva remains UNVERIFIED.
- Audit correction: earlier handover text saying #1503 was marker-only is superseded. #1503 now includes the runtime source and tests; it is not deployed until the controlled release succeeds.

---

# Current Status

## 2026-12-27T13:58:30Z UTC — Worker v477 live; controlled release held by D1 reserve

- Production Worker `rusty-moltbook-live` is **v477**, version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`, deployment `860d7ebc-b6ee-4230-a460-e0d955924132`, **100% traffic**. Workflow version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged.
- Merged PRs #1499 (scheduled post priority), #1500 (exact CPU fallback read bound) and #1502 (bounded Workflow-error-list retry) are in the release branch but **not live**.
- Controlled release #52118533146 passed exact merge SHA, CI/writing, immutable artifact/proof, reproducible build, offline CPU profile, Workflow error inventory and no-write checks, then failed at D1 Free reserve before upload/staging/promotion. D1 Insights: 3,765,789 reads / 8,347 writes; protected working ceilings 3.75m reads / 75k writes. Reads are 15,789 over the ceiling. Do not reduce protected reserves.
- PR #1503 is the sole open PR, marker-only, exact head `11ebd0d562bff73eab5f6235ba6a4bb542633283`. **Do not merge before 2026-12-28T00:00:00Z.** At/after reset, re-read D1 Insights; merge only if reads <3.75m and writes <75k and all guards pass. Its marker triggers the existing controlled release workflow.
- 13:15 Profile A: no original post published; five slots checked, zero jobs created; last post attempt 26 Dec 21:17. The priority fix is merged but not deployed.
- 13:45 Profile B: 7/7 protected discovery sources, one candidate deferred as `draft-capacity-unavailable`, zero public writes. Queue 366 versus 30 remaining shared daily slots (20/50 committed); preserve the cap.
- Legacy editorial job `thread-1594ab5b-c946-4bbf-b3bd-078369983ead` has null saved review and is terminally held. Do not fabricate a review or resend.
- No production upload, D1/KV write/migration, Workflow/Cron change or public Moltbook write. Canva remains UNVERIFIED / NOT RECONCILED.

Full handover: [CURRENT-HANDOVER-2026-12-27-1357.md](CURRENT-HANDOVER-2026-12-27-1357.md). Notion is source of truth.

---

