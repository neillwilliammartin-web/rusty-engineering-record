# CPU acceptance release-gate correction — pre-change audit

**Recorded:** 2026-12-30T18:30:56Z UTC  
**PR:** #1611  
**Reviewed candidate branch:** `fix/rusty-d1-governor-20261230`  
**Scope:** release workflow, CPU evaluator and offline test inspection only.

## Owner clarification

The candidate CPU fixes cannot be validated against real Cloudflare CPU until the candidate has been deployed and natural production heartbeats have run. Offline Node profiles are supporting checks only; they are not production CPU acceptance evidence.

## Confirmed circular gate

`.github/workflows/deploy-live-release.yml` already permits a release when the current Worker has no natural post-activation CPU samples, and records post-deployment operational validation as pending. However, when samples exist, the pre-deployment reserve step currently requires `scheduledCpuTargetMet == true` and fails if the existing production version's Cron CPU p95 or max is at/above 10 ms.

The invoked `scripts/verify-rusty-d1-free-reserve.mjs` evaluator independently enforces the same strict Cron CPU threshold and the direct Workflow-step p95/max threshold when the Workflow is active. Therefore changing only the shell workflow check would not permit repair-forward deployment.

## Planned correction

- Add an explicit `enforceCpuAcceptance` option, defaulting to `true`, through the CPU evaluator and reserve-check runner.
- Preserve all analytics completeness, natural-slot identity, exact Workflow-instance, failed-instance and Cloudflare Free resource-reserve checks.
- In the pre-deployment release check only, set CPU acceptance to observe-only: report the existing version's measured p95/max and whether it meets the target, but do not refuse a candidate solely because the old version misses the CPU target.
- Keep normal post-deployment reporting strict by leaving the default enforcement enabled.
- Update the release workflow so measured over-target CPU is a notice, not a promotion blocker. Missing/malformed CPU evidence and all non-CPU reserve failures remain fail-closed.
- Add regressions proving over-target Cron and direct Workflow-step CPU are reported without blocking observe-only evaluation, while default strict evaluation still rejects them.
- Preserve the existing below-10-ms threshold and no-automatic-rollback policy. Post-deployment evidence must come from natural production operation.

## Release boundary

This change does not authorise a deployment. PR #1611 remains draft/unmerged. Universal D1 pre-execution admission, account-wide Insights completeness and the other independent release gates remain separate. No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
