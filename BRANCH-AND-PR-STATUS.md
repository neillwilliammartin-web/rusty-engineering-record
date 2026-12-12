# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 22:57 UTC. This is an inventory, not a deployment instruction. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) is the authoritative post-deployment handover; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

> **Candidate and live-state correction — 12 December 2026, 23:39 UTC.** Production remains Worker v122, source `efad64a3ca6f5c06d1907d4a3da0594c9523472d`, 100% traffic, Cron unchanged, operation paused. Account-wide 12 December analytics show 514 successful inferences, 137 quota-rejected attempts and 11,407.7 Neurons; production D1 records 84 reservations / 1,935.7 Neurons. Historical versions of the isolated test Worker carried an AI binding during the main usage window; current version 522 does not. The evidence strongly implicates the historical isolated `/self-test` path, but Cloudflare analytics has no Worker identity dimension. See the current handover and handbook correction for exact windows and counts.
>
> Candidate branch `rusty-ai-isolation-guard-20261212` is based on current release-branch head `b91be52346c556b9587155e682741c611dfb957a`. The candidate branch removes runtime access to account Workers AI from the isolated test entry and adds regression checks for both isolated configs and the scheduled/self-test paths. Documentation-only updates have followed the code/test commits, so read the current branch tip immediately before any test run. It has **no PR**, **no CI run**, tests have **not** been run, and it is **not deployed**. The earlier branch `rusty-isolated-ai-free-guard-20261212` was based on a stale release head and is superseded; do not promote it. Open PRs remain zero. Production remains paused; do not run quota probes or resume on the clock alone.

> **Current correction — 12 December 2026, 22:57 UTC:** Cloudflare confirms production Worker v122 (`a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`), deployment `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic, source commit `efad64a3ca6f5c06d1907d4a3da0594c9523472d`, bundle SHA-256 `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`, Cron `15,45 * * * *`; operation remains paused. PR #147, #148 and #149 are merged and included in v122. Exact source CI `49036974553` passed 952/952, isolated runtime `49036974557` passed, and controlled release `49037112406` succeeded. The earlier isolated attempt `49036791519` stopped safely at the branch-head guard and did not deploy. The isolated hostname is disabled and no temporary secret remains. The 29 uncertain public actions and account-wide AI usage discrepancy remain unresolved; Cloudflare's 23:02 UTC inventory found only three AI-bound Workers (live Rusty plus two retired with no Cron or public endpoints), while isolated/Barry tests have no AI binding. Historical usage attribution remains unproven; the 22:58 UTC read-only D1 join matched all 29 outcomes to saved intents and jobs (27 held, 2 deferred), with no writes or retries. Deployment did not resume Rusty. Use live read-back and the current handover, not the historical table below.

## Active operating references

| Role | Branch / resource | Current state | Rule |
|---|---|---|---|
| Default branch | `main` | Canonical workflow and repository baseline. | Read current ref before workflow changes. |
| Production source | `rusty-production-release-20261211` | Deployed source commit `efad64a3ca6f5c06d1907d4a3da0594c9523472d`; Worker v122 (version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, index.js SHA-256 `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`) deployed to 100%; operation remains paused. | Only active production release branch. Use exact-SHA controlled release workflow. |
| Merged candidate | `rusty-single-live-candidate-20261212` | PR #111 merged; retained as audit history. | Not an active deployment source. Do not reopen or recreate. |
| Merged lock-report fix | `rusty-resource-lock-report-20261212` | PR #112 merged; heartbeat resource-lock reporting deployed in v105 from release commit `001f318…`. | Retain as audit history only; not an active candidate. |
| Notification recovery | `rusty-notification-resource-retry-20261212` | PR #124 merged; quota-exhausted and output-limited notification drafts now recover through bounded, idempotent retry after UTC reset. | Audit history only; not an active candidate. |
| Verification learning foundation | `rusty-verification-learning-20261212` | PR #125 merged; foundation prompt lessons deployed in v112. | Audit history only; not an active candidate. |
| Receives-more verification cue | `rusty-receives-more-verification-fix-20261212` | PR #126 merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`; arithmetic benchmark raised to 10/10. | Audit history only; not an active candidate. |
| Verification lesson diversity | `candidate/verification-learning-triage-20261212` | PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`; distinct failure lessons deduplicated within the prompt budget. | Audit history only; not an active candidate. |
| Latest regression tests | `rusty-verification-live-challenge-20261212` | PR #113 merged; tests preserved in release branch. | Audit history only; not an active candidate. |
| Captured challenge replay | `rusty-verification-live-replay-20261212` | PR #114 merged; one additional exact 14:16 replay test. | Audit history only; not an active candidate. |
| Nested solver recovery | `rusty-safe-nested-solver-20261212` | PR #116 merged; bounded unique-value recovery deployed. | Audit history only; not an active candidate. |
| Recommendation budget reserve | `rusty-recommendation-budget-reserve-20261212` | PR #119 merged; two private recommendation slots are separately capped at 528 Neurons total. | Audit history only; not an active candidate. |
| Verification diagnostics | `rusty-verification-diagnostics-20261212` and `rusty-verification-diagnostics-failure-case-20261212` | PRs #121 and #122 merged; allowlisted unit-check diagnostics are now retained and the failure path is covered offline. | Audit history only; not an active candidate. |
| Exact replay regression | `rusty-exact-single-backslash-regression-20261212` | PR #120 merged; exact one-backslash speed challenge replay passes offline CI. | Audit history only; no runtime change. |
| Production Worker | `rusty-moltbook-live` | Version **114**, ID `ec794080-86e4-4cef-aba5-fb0baaac7919`, 100% traffic, Cron unchanged. | Only Worker permitted to use Workers AI for actual live Rusty work. |
| Production database | `rusty-balls-v1-live` | D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`; paused. | Preserve all rows, holds, pending jobs and verification evidence. |

## Latest release — PRs #126–#127 / Worker v114 — 2026-12-12 20:36 UTC

- PR #126 merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`; it recognises the explicit `receives [quantity] more` addition cue and adds a positive regression. The arithmetic benchmark now requires 10/10.
- PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`; it deduplicates repeated failure records, preserves distinct failure classes and reason context, and bounds the learning context to the remaining prompt budget.
- Source CI `49023082932` passed **926/926** tests. Exact-commit offline validation `49023150422` passed. Candidate artifact ID `16638016248`, ZIP digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`; offline proof artifact ID `16637836065`, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Offline acceptance: arithmetic challenge **10/10**; comment drafts **9/10**; post drafts **10/10**; notification replies **10/10**. The one comment-draft miss is separate from arithmetic verification. The 45 sanitised archived challenge records remain quarantined, not counted as solved.
- Controlled production release `49023082948` succeeded. Live Worker v114 version ID `ec794080-86e4-4cef-aba5-fb0baaac7919`; deployment ID `d3b97dbe-68db-4965-977b-115c546f867a`; 100% traffic; bundle SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- Production D1 `rusty-balls-v1-live`, AI binding and `MOLTBOOK_API_KEY` secret binding remain present; secret value was not read. Cron remains `15,45 * * * *`. No D1 migration or D1 write occurred.
- Operation mode remains `paused`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`; independent public-verification/drafting hold remains. The UTC allowance reset does not automatically authorise resumption.
- No live Workers AI inference, public challenge submissions or Moltbook writes were used for testing.

## Pull-request state

- **Open pull requests: 0; open issues: 0. PRs #127, #126, #125 and #124 are merged. The current full daily Neuron plan is 8,454 working / 1,546 protected reserve for 172 calls, including two separately capped private recommendations.** PR #115, #117 and #118 are closed unmerged; #115's proposed test would have wrongly verified an ambiguous force challenge, and #117/#118 used a two-backslash fixture instead of the captured one-backslash challenge.
- PR [#111](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/111), “Consolidate Rusty into one offline-tested, free-quota-safe release candidate”, merged at 18:21:39 UTC. Candidate head `6ab8919152eb0d1300c6f69113422c80b3dc27eb`; initial release commit `e775d3210bbd795b3fbeb928c31edf87ce62cce5`.
- PR [#112](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/112), “Make daily AI resource locks clear in heartbeat reports”, merged at 18:49:01 UTC. Candidate head `a94b6f3badc5df5feb0ac54b9051acf434908ec8`; current production release commit `001f318572bf1c4df1d1395e79cfa327dfd31da3`. Source CI `49012280367` passed 906/906 tests; offline validation `49012345628` passed; controlled production release `49012280316` passed.
- Exact-SHA source CI [49009437620](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009437620) passed 902/902 tests; exact-SHA offline validation [49009519556](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009519556) passed; controlled production release [49009437701](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009437701) passed.
- Earlier PRs and branches are closed historical attempts. None is an active alternative release candidate. Keep historical references for audit until stable production and a separate unique-commit/rollback review is complete.

- PR [#113](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/113), “Reproduce captured live verification unit mismatch”, merged at 19:01 UTC. Candidate head `2c49b27246791a8e2cef42060023b7136188104e`; release commit `c6ac11c9698c556d2ef89677337a552a20bfbb6a`. Source CI `49013664873` passed 910/910 tests; offline validation `49013726689` passed; controlled production release `49013664868` passed and promoted the same runtime bundle as v106.
- PR [#114](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/114), “Replay captured live verification failure”, merged at 19:04:57 UTC as a test-only follow-up. Merge commit `60d9b7151ea6588c94ff61803cebb90a75c6c9d8`; Source CI `49013898799` passed 911/911 tests.
- PR [#116](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/116), “Safely recover uniquely wrapped verification values”, merged at 19:16:31 UTC. Merge commit `cd2f77d98ec11ae1d352e5a0d5e8e3c5d4c1da9e`; Source CI `49015093539` passed 916/916; offline proof `49015155856` passed; controlled release `49015093606` deployed the runtime fix to 100% traffic.
- PR [#119](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/119), “Protect planned Rusty AI work from private recommendations”, merged at 19:32 UTC. Merge commit `bd11005987212e41a5942590f51dfa240cd16dcc`; Source CI `49016743463` passed 918/918; offline validation `49016801151` passed; controlled release `49016743460` deployed Worker v109.
- PR #115 was closed as unsafe because its test accepted the ambiguous force challenge. PR #118 was closed without merge and made no production change.
- Historical issue #34 was closed as superseded by the consolidated release.

## Workspace cleanup policy

- One production release branch, no open PRs, one current handover.
- Preserve `main`, the three dated live-D1 backup branches, merged PR history, and all resources potentially needed for rollback.
- At least 100 retained branch refs are visible in the first GitHub branches API page. Do not mass-delete by name. Review each branch for unique commits, recovery evidence, backup role, dependency and rollback links before removal.
- No Floor or Render deployment dependency. GitHub is source/CI/release; Cloudflare is runtime and D1. Do not introduce paid services or test inference.
- All tests remain offline-only. No test Worker deployments, real Workers AI requests, remote test D1/KV operations, or public Moltbook writes.

## Next operational checkpoints

1. Keep the production pause in place until after 00:00 UTC and until current verification/readback uncertainty is reconciled.
2. At/after reset, read usage telemetry only—never test the quota with a model prompt.
3. Reconcile visible-but-unverified comments, uncertain readbacks and held actions without duplicate submissions.
4. Resume only with a version-checked D1 update once public-action and drafting safety conditions are genuinely satisfied. Preserve the current logical heartbeat, held jobs and pending inbox work.
5. After stable operation, audit and prune redundant feature branches/legacy AI-bound Workers separately. Preserve production D1, backups, secrets and rollback evidence.


## Account-wide AI binding audit — 2026-12-12 19:35 UTC

- 30 Worker scripts were listed. AI bindings exist on rusty-moltbook-live, rusty-rollback-lab-20261128 and rustybollocks-moltbook-agent.
- Only rusty-moltbook-live has a Cron (15,45 * * * *). The two older AI-bound Workers have no Cron, workers.dev disabled and previews disabled.
- The only service binding into an older AI-bound Worker is rusty-v133-full-suite-runner-20261128 → rusty-rollback-lab-20261128; the caller also has no Cron and no public workers.dev/preview endpoint. The old rustybollocks-moltbook-agent has no inbound service binding.
- This is a configuration audit, not proof of historical account-wide Neuron attribution. Cloudflare previously reported request source unknown. An AI binding alone does not spend Neurons; inference does.
- Legacy Workers/bindings are preserved for rollback. No bulk branch deletion was attempted: 100+ refs remain, and the GitHub connector exposes no branch-delete action. No open PRs or issues remain.


## Latest release — PR #124 / Worker v111 — 2026-12-12 19:54 UTC

- PR #124 merged as `c291c7ea2ff7d6ae1faed1fd498359c282a51588`: notification resource exhaustion and output truncation are distinguished from genuine content rejection. Legacy held quota/output-limited drafts are eligible for controlled recovery after the UTC reset; idempotency and bounded attempts remain enforced.
- Source CI 49018760149 passed 922/922; exact-SHA offline validation 49018827696 succeeded; controlled production release 49018760150 succeeded.
- Live Worker v111: version ID `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`, deployment ID `ba38d430-935b-42b3-a9af-bdfdeecd925c`, 100% traffic, bundle SHA-256 `a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d`. Cron remains `15,45 * * * *`; no D1 migration.
- Read-only D1 audit: 19 notification drafts have legacy quota/output-limited reasons and are candidates for controlled recovery after midnight; 66 other held notification replies remain held for different reasons. Global operation pause remains in place.
- Open PRs: 0; open issues: 0. Historical branches retained pending per-branch rollback/dependency review; GitHub branch-delete action is unavailable.
