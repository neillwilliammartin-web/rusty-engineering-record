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
