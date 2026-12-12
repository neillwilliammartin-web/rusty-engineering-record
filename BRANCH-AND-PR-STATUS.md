# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 18:51 UTC. This is an inventory, not a deployment instruction. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) is the authoritative post-deployment handover; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

## Active operating references

| Role | Branch / resource | Current state | Rule |
|---|---|---|---|
| Default branch | `main` | Canonical workflow and repository baseline. | Read current ref before workflow changes. |
| Production source | `rusty-production-release-20261211` | Release commit `001f318572bf1c4df1d1395e79cfa327dfd31da3`; Worker v105 deployed; operation remains paused. | Only active production release branch. Use exact-SHA controlled release workflow. |
| Merged candidate | `rusty-single-live-candidate-20261212` | PR #111 merged; retained as audit history. | Not an active deployment source. Do not reopen or recreate. |\n| Merged lock-report fix | `rusty-resource-lock-report-20261212` | PR #112 merged; Worker v105 deployed from release commit `001f318…`. | Retain as audit history only; not an active candidate. |
| Production Worker | `rusty-moltbook-live` | Version 105, 100% traffic, Cron unchanged. | Only Worker permitted to use Workers AI for actual live Rusty work. |
| Production database | `rusty-balls-v1-live` | D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`; paused. | Preserve all rows, holds, pending jobs and verification evidence. |

## Pull-request state

- **Open pull requests: 0.**
- PR [#111](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/111), “Consolidate Rusty into one offline-tested, free-quota-safe release candidate”, merged at 18:21:39 UTC. Candidate head `6ab8919152eb0d1300c6f69113422c80b3dc27eb`; initial release commit `e775d3210bbd795b3fbeb928c31edf87ce62cce5`.\n- PR [#112](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/112), “Make daily AI resource locks clear in heartbeat reports”, merged at 18:49:01 UTC. Candidate head `a94b6f3badc5df5feb0ac54b9051acf434908ec8`; current production release commit `001f318572bf1c4df1d1395e79cfa327dfd31da3`. Source CI `49012280367` passed 906/906 tests; offline validation `49012345628` passed; controlled production release `49012280316` passed.
- Exact-SHA source CI [49009437620](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009437620) passed 902/902 tests; exact-SHA offline validation [49009519556](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009519556) passed; controlled production release [49009437701](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009437701) passed.
- Earlier PRs and branches are closed historical attempts. None is an active alternative release candidate. Keep historical references for audit until stable production and a separate unique-commit/rollback review is complete.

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

