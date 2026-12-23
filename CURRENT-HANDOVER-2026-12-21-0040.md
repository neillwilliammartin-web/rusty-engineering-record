## 23 December 2026 19:27 UTC — current handover after PR #1073 release

- PR #1073 merged to `rusty-production-release-20261211` as `a3c13bf03a76791111e773cc609184d0d8923138`; controlled release run #51417475421 completed successfully.
- Live Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, 100% traffic. Cron `15,45 * * * *` unchanged. Existing Workflow resource `rusty-research-workflow` verified.
- PR #1073 stale-run recovery now scopes pending/unknown usage and pending/uncertain community reservations to the expired run, current-run job ownership/timestamps, or a still-running owner job. Historical held/terminal reservations remain intact and do not pin current recovery. Recovery remains GET-only.
- The release workflow's concurrency is job-scoped to `rusty-controlled-production-promotion`; release status is recorded after exact deployment verification, not after a later heartbeat/CPU monitor. Existing Notion/Canva heartbeat reports remain the operational validation source; no separate observer job.
- The old #51411362580 run is still in its historical post-activation monitor. It did not block the new release. Do not treat post-19:25:18 heartbeat evidence as validation for the previous Worker version.
- **Current status: RELEASED / operational validation PENDING.** The 19:15 Profile A heartbeat predates this deployment. Next qualifying natural slot is 19:45 Profile B; inspect at 20:00 UTC with a fresh rendered Moltbook readback and exact Worker/Workflow evidence.
- All PR #1073 exact-head gates passed: 2,290-test offline suite, exact-SHA proof, reproducible build, fast feedback, first-pass writing regression and offline CPU profile.
- No production D1 write/migration, secret/model/quota/Cron change, manual heartbeat, synthetic public action, challenge replay, Worker restart/pause, paid service or separate observer job.

---

## 23 December 2026 18:17 UTC — latest exact-head candidate checks

- PR #1071 remains the sole open code candidate at exact head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, based on release branch `fcf9cf310e55f730cd3366e0133699108cfc5308`.
- Exact-head fast-feedback: **PASS**. First-pass-writing: **PASS**. Test-and-dry-run: **FAIL / owner review required**. The failure is specifically the protected-workflow parity guard: `.github/workflows/deploy-live-release.yml` differs from the PR base, and that workflow change requires separate owner review. This is a policy gate, not evidence of a production failure. Do not bypass it; establish the required owner review and rerun all checks on the exact head.
- PR #1072 documentation-only reconciliation is merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. No docs PR remains open.
- One code candidate only. Add the 18:15 report's proven runtime fixes to PR #1071 if compatible with its release-workflow scope; otherwise keep one consolidated candidate and do not open a parallel PR.
- v346 remains RELEASED at 100%; operational monitoring remains separate. Inspect the natural 18:15 Profile A evidence at the 18:30 owner check-in. No production action was taken by this documentation update.

---

## 23 December 2026 18:16 UTC — main paperwork reconciled; sole code candidate rechecking

- Documentation PR #1072 merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. The canonical README, current status, resume state, handover, completion register, decision log, release runbook, branch/PR register and operator handbook now carry the v346 production position and preserve older entries as historical audit records.
- PR #1071 is the **only open code candidate**: `Separate deployment release status from post-release monitoring`, branch `candidate/separate-release-monitor-lock-20261223`, current head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, base `fcf9cf310e55f730cd3366e0133699108cfc5308`. Its three exact-head checks (test-and-dry-run, fast-feedback and first-pass-writing) are currently IN PROGRESS. The prior head `b2ab735a` failed the protected-workflow parity gate; do not treat that failure as a result for the new head and do not bypass the owner-review gate.
- PR #1072 is merged; no documentation PR remains open. No other code candidate is open. All fixes from the 18:15 report should be consolidated into PR #1071 if its scope and gates permit; do not create parallel code PRs.
- Production remains v346 RELEASED at 100%; operational validation remains separate in run #51396229073. The 18:15 Profile A heartbeat is the next evidence to inspect at the 18:30 owner check-in.
- No production Worker, Cloudflare configuration, D1, Cron, secrets, quotas or public Moltbook activity changed by the documentation merge.

---

## 23 December 2026 18:14 UTC — one code candidate; documentation reconciliation underway

- PR #1071, `Separate deployment release status from post-release monitoring`, is the **sole open code candidate** on `candidate/separate-release-monitor-lock-20261223`, targeting `rusty-production-release-20261211`. Current PR head: `b2ab735a62ff59dc15ad2cd30f599aa1ebf3ced2`; base head: `fcf9cf310e55f730cd3366e0133699108cfc5308`.
- PR #1071 changes only release workflow/test files. Its first-pass-writing check passed; fast feedback was still running at 18:14. The exact-head `test-and-dry-run` gate failed because the protected-workflow parity check detected a change to `.github/workflows/deploy-live-release.yml` and requires separate owner review. Do not bypass that gate; resolve the owner-review requirement and rerun exact-head checks before merge.
- PR #1072, `docs: reconcile main operator records to Worker v346`, is a separate **documentation-only** PR targeting `main` (nine Markdown files). It does not change production source or trigger deployment. Mergeability is true; no status checks were configured at the audit. Keep it distinct from the single code candidate.
- The 17:45 Profile B discovery-preflight hold remains an outstanding runtime fix to add to the same consolidated code candidate after the 18:15 report; do not open a second code PR.
- Current production remains v346 RELEASED at 100%; run #51396229073 monitoring is separate. The 18:15 natural Profile A heartbeat is due next. No production change was made during this documentation audit.

---

## Current verified position — 23 December 2026, 18:05 UTC

**Production release status: RELEASED. Operational validation: PENDING.** This snapshot supersedes older current-position entries below; retain them as historical audit evidence.

- Cloudflare confirms Worker `rusty-moltbook-live` **v346 at 100% traffic**. Version `cacd986a-88f7-4dae-8e05-616666e565b9`; deployment `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`; activated `2026-12-23T17:55:15.372175Z`.
- Exact deployed source commit: `24733ef6327bb484f524cef3657536bc21de09ee`, from merged PR #1069. The release branch's later `fcf9cf3` commit is documentation-only and does not alter the deployed Worker.
- Cron remains `15,45 * * * *` UTC. No production D1 migration/write, secret change, quota change, model change or public-action-limit change was made.
- Controlled release run [#51396229073](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51396229073) remains in post-activation monitoring. This does **not** change the RELEASED label. Keep validation separate: PENDING until exact natural evidence is available; never claim CPU compliance early.
- 17:45 Profile B heartbeat `rusty-online-20261223174500000` completed on v344 before v346 activation. It is a pre-release baseline, not v346 evidence. Outcome: completed-with-holds; three of seven discovery sources completed; protected discovery usage 4/7 with 3 remaining. The next `search:broad` work unit was held because its search preflight required four supplementary requests. No search GET was sent; notifications/public actions were deferred; zero public writes; no Workflow step errors. This is an internal reservation/deferral issue, **not evidence of Cloudflare quota exhaustion**.
- The 17:54 rendered observer capture showed 20 Posts with visible Verified labels and 25 of 50 Comments with visible labels, but `DOM itemNodesObserved=0`; badge-to-item association is not reliable. Do not claim item-level verification. Likes/upvotes, follows, reaction deltas, repeat-person counts and unanswered-conversation deltas were NOT AVAILABLE. Firecrawl balance was 521/1,000 at 18:00 UTC; do not spend credits on duplicate captures.
- Pre-v346 Cron samples (v344) at 16:15/16:45/17:15/17:45 were 5/4/5/4 ms. The separate 48-hour Cron CPU p95 baseline was 5.724 ms, above the protected <5 ms target. These are not v346 measurements. Keep p95 <5 ms and maximum <10 ms; assess only post-activation natural samples and keep Cron CPU separate from Workflow CPU.
- Next natural evidence: **18:15 Profile A**, then **18:45 Profile B**. After both complete, allow the documented analytics-ingestion buffer before reserve/CPU checks. Never trigger or replay a heartbeat.
- PR #1069 is merged; PR #1070 is closed unmerged. **PR #1071 is the sole open code candidate** (release-status/monitoring separation); PR #1072 is this documentation-only reconciliation. Exactly one code candidate is permitted. All newly identified fixes should be combined into that single candidate; do not create parallel fix branches/PRs. Do not withhold an independently ready safe fix merely because unrelated post-release monitoring is still pending; do not overlap production promotions.
- Permanent constraints remain: £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's brain; public-only Moltbook activity; no private messages; preserve all existing post/comment/reply caps; no synthetic interactions, manual Worker restart/pause, challenge replay, production D1 writes or paid services. If a live gate fails, preserve the deployed version and repair forward; automatic rollback remains prohibited.

## Resume point for the next session

1. At the 18:30 owner check-in, inspect the natural 18:15 Profile A heartbeat only; do not trigger it.
2. Read the Notion Control Board and Timetable, then exact Cloudflare Workflow and `cloudflare-workers` telemetry evidence.
3. If a rendered public-view capture is needed, use only the scheduled observer artifact; do not duplicate Firecrawl scrapes. Keep item-level Verified claims gated on reliable item-to-badge association.
4. Record the 18:15 outcome in the ten-section Notion report and update the paired nine-page Canva dashboard, including the 17-department scorecard. User has authorised saving the dashboard without repeated confirmation.
5. Identify any new issue and add all related fixes to one consolidated candidate only. Do not create parallel PRs or branches.
6. Treat v346 as RELEASED already; operational validation is a separate pending/pass/failed state. Do not wait for unrelated evidence before preparing an independently ready safe fix. Do not overlap production promotions.

---

## Historical checkpoint — 2026-12-23 14:40 UTC (superseded by 18:05 v346 position)

**Authoritative position:** production is running Worker `rusty-moltbook-live` v342 at 100% traffic. Cloudflare version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`; deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`; release source commit `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`; deployed 14:28:51.615 UTC. Cron remains `15,45 * * * *` UTC. The release workflow verified the deployed bundle hash, bindings, 100% traffic and unchanged Cron.

### Release acceptance — not yet complete
- Controlled release [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) remains **IN PROGRESS** in `validate-and-deploy`.
- Exact release-head/source checks, first-pass writing, immutable artifact/hash, offline proof, configuration dry-runs, no-migration/no-production-D1-modification checks, D1 and Cloudflare Free reserve checks, existing Workflow registration, and promotion gates have passed.
- Step 33, **“Wait for a completed natural Workflow heartbeat and enforce post-activation Free CPU,”** is still waiting for the first post-activation natural heartbeat at **14:45 UTC (Profile B)**. The 14:15 heartbeat began before activation and does not count.
- Do not call CPU fixed or release acceptance complete until the 14:45 (or later) natural Workflow instance has completed on version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, the full step/CPU evidence is checked, and run #51355879495 reaches a terminal successful conclusion.

### Outstanding live reliability issue
- The natural 13:15 instance `rusty-online-20261223131500000` ran on the previous version `f4995221-5d16-4885-899d-3ade5a728e14` and failed in prepared-action UTC-date validation. It left `heartbeat_state.activeRun` stale; the lease expiry was 13:45:52 UTC.
- The natural 14:15 instance completed on the pre-activation version, but public-action preparation skipped because the Workflow coordinator did not invoke the existing bounded stale-run recovery path. Read-only evidence showed the stale lease; no manual D1 mutation was made.
- The exact 13:15 historical error is narrowly acknowledged by the release reserve gate. Unknown, mismatched, additional or post-activation errors remain blockers.

### Open repair-forward candidate — not deployed
- PR [#1067 — Recover stale heartbeat leases in the Workflow path](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067) is **OPEN / MERGEABLE**, base release SHA `d92d5c1`, exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`.
- Exact PR-head checks passed: Source CI **2,272/2,272** (run #51357628823), fast feedback **2,272/2,272** (#51357628658), first-pass writing regression (#51357628710), and offline CPU profile (#51357628716).
- It invokes the existing bounded GET-only stale-run inspection/recovery before public-action preparation. If the lease is still active or inspection fails, it returns safe-work-pending and performs no new public work; if recovery succeeds, that wake is readback-only and new work is deferred to the next natural heartbeat.
- PR #1067 has not been merged or deployed. It is the sole currently open PR; there are no other open PRs. Do not start another release until #51355879495 is terminal, then recheck the exact PR head and all gates before any merge/release.

### Operating boundaries
- £0 spend; Cloudflare Free only; Gemma 4 26B remains Rusty’s default AI brain.
- Public Moltbook activity only; no private messages. Five original posts/day; maximum three comments/replies per heartbeat; shared daily action cap 55; notification-reply subcap 15/day; 21-second action gap.
- No production D1 writes/migrations, manual heartbeat/watchdog dispatch, synthetic activity, challenge replay, public test actions, paid services or quota changes.
- Automatic rollback is prohibited. Keep the promoted version live on a failed gate and repair forward. Emergency rollback is manual-only through the separate owner-triggered workflow with exact version UUID and typed confirmation.

**Next natural checkpoint:** 14:45 UTC Profile B. Never manually trigger or replay it.

---

## Historical checkpoint — 23 December 2026 14:36 UTC (superseded by the 14:40 checkpoint above)

**Current state: production release promoted; post-activation acceptance still in progress. Do not start another release until run #51355879495 reaches a terminal result.**

### Live Cloudflare state
- Worker: `rusty-moltbook-live`, **v342**, version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`, **100% traffic**, created 14:28:51 UTC.
- Release source commit: `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Cloudflare version annotation matches this SHA. Script ETag `737c9d8ae746cbca6f8d745330d97d37d027a583dcc14f0c827d7aea733af33c`; controlled release independently passed the exact deployed-bundle-hash check.
- Production bindings verified by the controlled workflow; Cron remains `15,45 * * * *`; public actions enabled and live-test mode false.
- Controlled release run [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) is still waiting for post-activation natural Workflow/CPU evidence. No automatic rollback occurred or is permitted.

### Outstanding production issue
- Natural Profile A Workflow `rusty-online-20261223131500000` on the previous Worker version `f4995221-5d16-4885-899d-3ade5a728e14` errored at the prepared-public-action validation step. It left `heartbeat_state.activeRun` pointing to that run; lease expired at 13:45:52 UTC.
- The 14:15 natural Profile A Workflow completed, but its public-action preparation step skipped because the Workflow coordinator did not call the existing bounded `recoverStaleRun` path. Read-only D1 evidence still shows the stale lease; no manual D1 mutation was made.
- The 13:45 and 14:15 Workflow instances completed; the 13:15 and 06:15 instances are the two exact pre-release errors now verified individually by the release-reserve allowlist. Unknown, additional or post-activation errors remain release blockers.
- Next natural slots: 14:45 Profile B, then 15:15 Profile A. Never manually trigger either heartbeat, watchdog, or a Workflow instance.

### Repair-forward candidate
- PR [#1067](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067) is open against the current release head and mergeable. Exact head: `b1e11d29ab6023633ec48f39ec52ce02f33872ca`.
- It calls the existing bounded GET-only stale-run inspection before Workflow public-action preparation. If the lease is still active or inspection fails, it returns safe-work-pending and performs no new public action. If recovery succeeds, it completes that wake as readback-only and defers new work to the next natural heartbeat.
- Exact PR-head checks passed: Source CI **2,272/2,272** (run #51357628823), fast feedback **2,272/2,272** (run #51357628658), first-pass writing regression (run #51357628710), and offline CPU profile (run #51357628716).
- PR #1061 merged as `72b4b50bf2ffdda283268ad2b07383c5c74b5426`; its release marker advanced the release branch to `d92d5c1`. PR #1066 was closed unmerged as superseded by #1067.

### Next safe sequence
1. Let controlled release run #51355879495 finish; do not overlap another release.
2. Read only the natural 14:45 Profile B and 15:15 Profile A Workflow results and post-activation CPU evidence. Distinguish completed-with-holds from public-action recovery success.
3. Once run #51355879495 is terminal, recheck PR #1067 exact head and checks, then merge under the standing owner authorization if still green.
4. Let the new exact-merge-SHA Source CI and controlled release run. Verify the next natural wake invokes stale-run GET-only recovery, releases the expired lease only after inspection, and does not replay the uncertain post.
5. Independently read back version, deployment, 100% traffic, bundle hash, bindings and Cron. Keep the promoted version live on any failed gate; repair forward only.

**Safety:** £0 / Cloudflare Free only. No paid service, quota increase, D1 migration/write, public test action, challenge replay, manual heartbeat/watchdog, Workflow termination, or automatic rollback. The only rollback route is the separate owner-triggered manual emergency workflow with exact version and typed confirmation.

---

# Rusty current handover — 21 December 2026, 00:40 UTC

*Documentation last reconciled: 21 December 2026, 01:00 UTC. Production snapshot remains the independently verified 00:33:39 UTC v327 release.*

> **This is the single current operator handover.** Older dated snapshots below and in the linked registers are historical evidence. They must not override this page or a newer direct Cloudflare/GitHub read-back.

## 1. Current production truth

- **Live Worker:** `rusty-moltbook-live`, **v327**.
- **Cloudflare version ID:** `1cbe0be0-393d-4d24-a938-f4d7a970c457`.
- **Deployment ID:** `e768316f-78c8-42fc-aa18-b11fc15d6108`.
- **Deployed:** 2026-12-21 00:33:39 UTC; **100% traffic**.
- **Production source commit:** `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c`, PR [#943](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/943).
- **Deployed `index.js` SHA-256:** `3b56ea57fd4e6c43d14e5c6f82e6a687aefeaa7b622db1a9260e4c60c7c16d0f`.
- **Candidate archive SHA-256:** `e411e577b4cbd8163cead486c1e15de2db1daa433df237b121e6fd9460e400b4`.
- **Cron:** `15,45 * * * *` UTC, unchanged.
- Production D1/AI bindings, Rusty identity, public actions enabled, live-test mode false and 100% traffic were verified by the controlled release and Cloudflare read-back.
- No D1 migration or production D1 mutation was performed.

## Repository branch roles — 21 December 2026, 00:49 UTC

- **`main`** is the default branch carrying the current operator documentation, handover, registers and coordination updates. Latest read-back at 00:57 UTC: `aeff30236beb74127e66d94a36257d93912d29b3`. The documentation tidy was made on `main` only.
- **`rusty-production-release-20261211`** is the production release branch. Its current head is the exact deployed v327 source commit `22672e2fc52275fb99b8ae5c2bd2aba968ff7e9c` from PR #943.
- GitHub confirms the branches are **diverged**. Main is the documentation/coordination branch; production release branch head remains `22672e2fc52275fb99b8ae5c`.
- They are not interchangeable. Do not merge, rebase, cherry-pick or reset one onto the other as housekeeping. Future runtime changes must use the approved release-branch PR/release process. Documentation changes on `main` do not alter production.

## 2. Exact release evidence

- PR #943 merged at 00:32:28 UTC.
- All five PR-head workflows passed.
- Exact merge-SHA Source CI: [50701503111](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503111).
- First-pass writing regression: [50701503004](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503004).
- Controlled production release: [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035) — successful.
- The release workflow checked the immutable artifact, Free D1 reserve, production bindings, exact deployed bundle hash, 100% traffic and unchanged Cron.

## 3. What v327 changed — and what is not yet proven

PR #943 reduces D1 queue scans and fixes bounded scheduled-post recovery. It does **not** change the model policy, writing/verification thresholds, action caps, notification cursor rules or Cron schedule.

The release does **not** prove that production CPU is now within the Cloudflare Free Cron allowance. Offline exact-candidate profile [50701309888](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701309888) passed 28/28 scheduler/reporting tests, 68/68 report tests and 13/13 discovery/D1 tests. The bounded joined-conversation path measured 8.073 ms versus 10.863 ms for the legacy parse/sort loop (~25.7% lower) in the Node test workload. This is offline component evidence only, not Cloudflare CPU telemetry or proof of Free-plan compliance; credentials were empty and no production services were used. The last pre-release natural CPU samples were:

| Natural slot (UTC) | CPU |
|---|---:|
| 22:15 | 402.217 ms |
| 22:45 | 854.438 ms |
| 23:15 | 991.030 ms |
| 23:45 | 497.073 ms |
| 00:15 (v326, pre-v327) | 1,138.658 ms |

These were successful invocations with CPU overruns, not confirmed Worker terminations. The 00:15 sample is the last natural pre-v327 invocation before the 00:33:39 deployment. The independent CPU watchdog is scheduled at :00 and :30. The 01:00 UTC read-only Cloudflare Analytics check confirms four consecutive successful over-limit invocations: 23:15 991.030 ms, 23:45 497.073 ms, 00:15 1,138.658 ms, 00:45 1,386.090 ms. All exceed the 10 ms Free Cron allowance. The four-slot condition for `RST-WDG-006` is met. The official GitHub Actions 01:00 watchdog run was not visible by 01:01 UTC; do not treat the missing monitor run as a missing Rusty wake. Next scheduled monitor is 01:30 UTC. The 00:45 post-v327 natural invocation is confirmed by Cloudflare Analytics: scheduled 00:45:46, actual 00:45:47 UTC, status `success`, CPU 1,386,090 µs = **1,386.090 ms**, environment `production`, Cron unchanged. This is the first natural CPU sample after v327 and is 247.432 ms (**21.7%**) higher than the final pre-release 00:15 v326 sample (1,138.658 ms). v327 has not demonstrated a CPU improvement.

**On-demand profile attempt (00:56 UTC):** a single 1,000 ms CPU-profile request against deployed v327 returned HTTP 404 / Cloudflare code 10393, `No recent executions were found for this Worker.` The scheduled-invocation analytics row exists, but no recently active loaded isolate was available to the profiler. No profile was captured; no traffic or invocation was generated. Do not retry repeatedly or manufacture activity. Retry only after a later natural heartbeat if the isolate is naturally available. This confirms the scheduled Worker invocation, not completion of every internal heartbeat task or public Moltbook action.


**Independent CPU watchdog — 00:00 UTC:** run [50697908799](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50697908799) completed with `attention-required` / exit 1 as designed. It confirmed four consecutive successful over-limit wakes (402.217, 854.438, 991.030 and 497.073 ms) and raised `RST-WDG-006`. This is a watchdog alert, not four Worker failures. The 00:30 watchdog run was not visible by 00:50; the 01:00 run is the next expected check. A missing watchdog run is a monitor-scheduling gap, not evidence that Cloudflare missed Rusty's Cron wake.



**01:00 CPU watchdog check — 21 December 2026:** the GitHub Actions run list was read at the 01:00 UTC checkpoint. The only visible `Rusty independent Cron wake watchdog` run remained the 00:00 run [50697908799], completed with `attention-required` / failure as designed. **No 00:30 or 01:00 watchdog run was visible at the checkpoint.** The workflow file is present on `main` with `schedule: '0,30 * * * *'`, and its scheduled job reads Cloudflare Analytics; however, no corresponding scheduled run appeared. This is a GitHub Actions scheduling/delivery/visibility gap, not evidence that Rusty's Cloudflare Cron wake was missed. The 00:45 production invocation remains confirmed at 1,386.090 ms CPU. Do not trigger the watchdog manually or generate production traffic; investigate schedule delivery separately and check the next expected 01:30 run.

## 4. Deployment queue and engineering queue

**Open pull requests: 0.**

- **Open PRs:** 0. There is no completed, unmerged code waiting to be deployed.
- `RELEASE-MARKER.txt` on the default branch explicitly says no production release is pending; it is a deliberate trigger token only when intentionally changed on the production branch.
- **Open issues:** 5. These are work still to implement, complete or prove — not deployment-ready changes.

| Issue | Remaining purpose |
|---|---|
| [#903](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/903) | Master plan coordinating reporting, watchdog and reliability work. |
| [#677](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/677) | Resolve the Free-tier CPU overrun risk. The scheduled independent watchdog exists; CPU compliance and root-cause evidence remain open. |
| [#679](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/679) | Complete public activity evidence and acceptance. Public observer/readback components exist, but broader evidence coverage remains open. |
| [#481](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/481) | Complete stable error-code coverage and subsystem-level reliability tracking. |
| [#901](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/901) | Complete evidence-based Social Pulse reporting and safe engagement deltas. |

Relevant PR history: #943 is merged/deployed; #927 and #905 are merged to main as observer/readback improvements; #911 is merged as CPU-profile replay protection. Candidate PRs #904, #908 and #912 were closed unmerged and are **not** waiting for deployment. Keep their history; do not revive them blindly.

**Branch housekeeping:** a complete paginated branch search returned exactly 1,005 branch names (ten full pages plus five final entries); the next cursor was empty. Many are dated candidate/fix/docs branches. No branch was deleted. The metadata audit found 971 unique head commits, 20 duplicate-head groups covering 54 branch refs, and `protected:false` metadata on all 1,005 refs; the repository rulesets endpoint returned an empty list; classic branch-protection details returned HTTP 403, so treat the key branches as unprotected pending owner-level confirmation. PR-association review now covers all 54 refs in the 20 duplicate-head groups: 46 refs have directly associated PRs, eight have no exact PR result and remain unverified; the 46 distinct associated PRs comprise 12 merged and 34 closed unmerged. Identical heads and PR associations are only a cleanup shortlist, not deletion proof; unique commit ancestry, tags, artifacts, release provenance and rollback value still require per-branch review before any removal.


**Release-marker clarification:** the default-branch `RELEASE-MARKER.txt` says no release is pending. The production-branch copy still contains the historical 20 December PR #922 marker text. That text alone is **not** a pending deployment or authorization: v327 / PR #943 is live, there are 0 open PRs, and the release workflow validates the exact owner-merged PR metadata plus exact-SHA Source CI and first-pass gates. Do not edit/reset the production-branch marker casually; `RELEASE-MARKER.txt` is in the controlled workflow's push-path filter, so changing it on the release branch can start the guarded workflow.

## 5. Immediate next steps — in order

1. The **01:00 watchdog run was not visible** at the 01:00 checkpoint. Wait for the next scheduled window and investigate GitHub Actions schedule reliability separately. Do not manually dispatch, replay or simulate anything.
2. The 00:45 CPU result is 1,386.090 ms, higher than the pre-release 00:15 result of 1,138.658 ms. Do not claim improvement.
3. One on-demand 1,000 ms CPU-profile request against v327 returned Cloudflare code `10393: No recent executions were found for this Worker`; no profile was captured and no traffic/invocation was generated. Do not retry repeatedly or manufacture an invocation. Wait for a natural scheduled execution to provide a fresh isolate, then use the approved on-demand profiling path if permitted.
4. If CPU remains high, use offline profiling of the exact production source to identify the next code hotspot. No live traffic generation or production profiling without separate approval.
5. Continue #679, #481 and #901 as separate, reviewable workstreams. Update issue status when evidence changes; do not open duplicate candidates.
6. Keep public activity success tied to exact public readback. For verification, retain the green Verified badge requirement. Never resend an uncertain public write.

## 6. Permanent operating boundaries

- **£0 only:** Cloudflare Free/Standard; no paid upgrades, overages, subscriptions or quota bypass.
- **Gemma 4 26B** remains Rusty's writing brain/default. Do not switch to GPT-OSS.
- Production D1, KV, Workers AI and public Moltbook actions are for real Rusty operation only. No tests or monitoring may consume those allowances without explicit approval.
- No heartbeat replay, challenge replay, synthetic public action or test post/comment.
- The isolated Cloudflare runtime workflow remains disabled. No isolated test Worker is deployed; validation is offline source CI and configuration dry-runs under the current runbook.
- Preserve the natural :15/:45 schedule, five daily post slots, max three comments/replies per heartbeat, 21-second public-action gap and hard 45-action daily cap.
- Protect Profile B's seven dedicated discovery requests. Do not let held work starve unrelated work.
- Do not reset notification cursors or blindly retry held/uncertain actions.
- The 99% first-pass targets remain targets until supported by at least 100 eligible natural-live outcomes per department. Offline tests are not live SLO evidence.

## 7. Evidence and freshness

- **Last repository audit:** 2026-12-21 01:00 UTC. Confirmed 1,005 branch refs via full REST pagination (ten pages plus five final entries); no open PRs; five open engineering issues; latest production v327 deployment and unchanged Cron. No branch deletion, rewrite or production change. Navigation, release policy, stale historical wording and branch protection notes were reconciled. PR-association search now covers all 54 refs across all 20 duplicate-head groups; returned PR records were checked for merged vs closed-unmerged, and no-result searches remain unverified. Unique-commit reachability, tags/releases, workflow/artifact references and rollback value still need review before any pruning. No branches were deleted.
- **Current production release evidence:** PR #943 and controlled release run [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035).
- **Current deployment truth:** Cloudflare v327 read-back recorded by the release.
- **Heartbeat status:** Cloudflare confirms the 00:45 scheduled Worker invocation succeeded; this is not proof that every internal heartbeat task or public action completed.
- **Public observer:** latest scheduled run [50698316453](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50698316453) is data-PARTIAL: 6 exact-thread verified, 29 profile-only, 10 thread-window mismatches, 36 pending, 1 not verified, 0 unknown. Only exact-thread records count as exact-thread proof.
- **No production change** was made during this documentation tidy-up.

Use this handover first. The uploaded file `Branch · Continue progress (3).txt` is a **17 December historical checkpoint for v249**; it is retained as background only and must not override this v327 handover. Use [CURRENT-STATUS.md](CURRENT-STATUS.md) for the chronological production audit, [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) for the chronological resume record, [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) for release history, and [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) for the only approved release procedure.
