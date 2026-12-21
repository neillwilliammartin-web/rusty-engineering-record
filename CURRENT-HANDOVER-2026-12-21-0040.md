# Rusty current handover — 21 December 2026, 00:40 UTC

*Documentation last reconciled: 21 December 2026, 00:51 UTC. Production snapshot remains the independently verified 00:33:39 UTC v327 release.*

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

- **`main`** is the default branch carrying the current operator documentation, handover, registers and coordination updates. The documentation tidy was made on `main` only.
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

These were successful invocations with CPU overruns, not confirmed Worker terminations. The 00:15 sample is the last natural pre-v327 invocation before the 00:33:39 deployment. The independent CPU watchdog is scheduled at :00 and :30. The next independent watchdog check is **01:00 UTC**, covering the four most recent natural slots; four consecutive CPU overruns are now evidenced. The 00:45 heartbeat is the first natural heartbeat after v327; its scheduled slot has passed, but its completion and CPU result are **not yet independently confirmed** in this handover. Do not report its result early.


**Watchdog scheduler note — 00:50 UTC:** GitHub Actions history contained no scheduled Cron/public watchdog run in the 00:25–00:40 creation window, so the expected 00:30 monitor run was not visible by 00:50. This is a possible GitHub Actions scheduling/delivery gap, **not evidence that Cloudflare missed Rusty's 00:15/00:45 wakes**. The 01:00 run is the next expected check; if it also fails to appear, track the monitor scheduler separately from Worker wake status.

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

**Branch housekeeping:** a complete paginated branch search returned exactly 1,005 branch names (ten full pages plus five final entries); the next cursor was empty. Many are dated candidate/fix/docs branches. No branch was deleted. The metadata audit found 971 unique head commits, 20 duplicate-head groups covering 54 branch refs, and `protected:false` metadata on all 1,005 refs; the repository rulesets endpoint returned an empty list; classic branch-protection details returned HTTP 403, so treat the key branches as unprotected pending owner-level confirmation. Identical heads are only a cleanup shortlist, not deletion proof; check PR associations, tags, release provenance and rollback value before any removal.

## 5. Immediate next steps — in order

1. Wait for the independent **01:00 CPU watchdog** result; it should confirm the natural 00:45 slot and its CPU time. Do not trigger, replay or simulate the heartbeat.
2. Compare the 00:45 CPU figure with the pre-release baseline above. Do not claim improvement without the measurement.
3. If CPU remains high, use only isolated offline profiling and the exact production source to identify the next code hotspot. No live traffic generation or production profiling without separate approval.
4. Continue #679, #481 and #901 as separate, reviewable workstreams. Update issue status when evidence changes; do not open duplicate candidates.
5. Keep public activity success tied to exact public readback. For verification, retain the green Verified badge requirement. Never resend an uncertain public write.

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

- **Last repository audit:** 2026-12-21 00:51 UTC. Documentation navigation and current release references were reconciled across README, mandatory instructions, operator handbook, simple guide, release runbook, status/resume files, branch/PR status and completion register.
- **Current production release evidence:** PR #943 and controlled release run [50701503035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50701503035).
- **Current deployment truth:** Cloudflare v327 read-back recorded by the release.
- **Heartbeat status:** the 00:45 post-v327 slot is awaiting independent confirmation; no result is claimed yet.
- **Public observer:** latest scheduled run [50698316453](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50698316453) is data-PARTIAL: 6 exact-thread verified, 29 profile-only, 10 thread-window mismatches, 36 pending, 1 not verified, 0 unknown. Only exact-thread records count as exact-thread proof.
- **No production change** was made during this documentation tidy-up.

Use this handover first. The uploaded file `Branch · Continue progress (3).txt` is a **17 December historical checkpoint for v249**; it is retained as background only and must not override this v327 handover. Use [CURRENT-STATUS.md](CURRENT-STATUS.md) for the chronological production audit, [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) for the chronological resume record, [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) for release history, and [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) for the only approved release procedure.
