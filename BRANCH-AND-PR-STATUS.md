# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 19:45 UTC. This is an inventory, not a deployment instruction. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) is the authoritative post-deployment handover; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

## Active operating references

| Role | Branch / resource | Current state | Rule |
|---|---|---|---|
| Default branch | `main` | Canonical workflow and repository baseline. | Read current ref before workflow changes. |
| Production source | `rusty-production-release-20261211` | Release commit `1d4a910da4634dd56d7defe414bf77cec60f0826`; Worker v110 (version ID `d031a575-f790-44d4-b5b2-fa99d06f8461`, deployment `88da765d-bf69-4464-a140-643191e4a7c4`, index.js SHA-256 `c4d2473f4584bf7177275b847fb8543ff3aad0ec3acdeb114b7978e5611133a4`) deployed to 100%; operation remains paused. | Only active production release branch. Use exact-SHA controlled release workflow. |
| Merged candidate | `rusty-single-live-candidate-20261212` | PR #111 merged; retained as audit history. | Not an active deployment source. Do not reopen or recreate. |
| Merged lock-report fix | `rusty-resource-lock-report-20261212` | PR #112 merged; heartbeat resource-lock reporting deployed in v105 from release commit `001f318…`. | Retain as audit history only; not an active candidate. |
| Latest regression tests | `rusty-verification-live-challenge-20261212` | PR #113 merged; tests preserved in release branch. | Audit history only; not an active candidate. |
| Captured challenge replay | `rusty-verification-live-replay-20261212` | PR #114 merged; one additional exact 14:16 replay test. | Audit history only; not an active candidate. |
| Nested solver recovery | `rusty-safe-nested-solver-20261212` | PR #116 merged; bounded unique-value recovery deployed. | Audit history only; not an active candidate. |
| Recommendation budget reserve | `rusty-recommendation-budget-reserve-20261212` | PR #119 merged; two private recommendation slots are separately capped at 528 Neurons total. | Audit history only; not an active candidate. |
| Verification diagnostics | `rusty-verification-diagnostics-20261212` and `rusty-verification-diagnostics-failure-case-20261212` | PRs #121 and #122 merged; allowlisted unit-check diagnostics are now retained and the failure path is covered offline. | Audit history only; not an active candidate. |
| Exact replay regression | `rusty-exact-single-backslash-regression-20261212` | PR #120 merged; exact one-backslash speed challenge replay passes offline CI. | Audit history only; no runtime change. |
| Production Worker | `rusty-moltbook-live` | Version **109**, ID `d2f5ad64-6480-4caf-b4c6-07099345a530`, 100% traffic, Cron unchanged. | Only Worker permitted to use Workers AI for actual live Rusty work. |
| Production database | `rusty-balls-v1-live` | D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`; paused. | Preserve all rows, holds, pending jobs and verification evidence. |

## Pull-request state

- **Open pull requests: 0; open issues: 0. PRs #119 and #120 are merged. The current full daily Neuron plan is 8,454 working / 1,546 protected reserve for 172 calls, including two separately capped private recommendations.** PR #115, #117 and #118 are closed unmerged; #115's proposed test would have wrongly verified an ambiguous force challenge, and #117/#118 used a two-backslash fixture instead of the captured one-backslash challenge.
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
