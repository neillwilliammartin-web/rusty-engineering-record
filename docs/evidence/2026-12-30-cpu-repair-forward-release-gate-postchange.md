# CPU repair-forward release gate — post-change checkpoint

**Recorded:** 2026-12-30T18:32:40Z UTC  
**PR:** #1611  
**Reviewed candidate head:** `825f8170abee1e426f4a3ff858bc34318fdcce33`

## Change made

- Added an explicit CPU acceptance mode: `strict` (default) or `observe`.
- Kept strict CPU enforcement as the default for ordinary reserve reports and post-deployment validation.
- In observe mode, Cron and direct Workflow-step p95/max are still calculated and returned, but an over-target result does not fail the reserve check.
- Kept Cloudflare analytics completeness, exact natural-slot matching, Workflow identity/event checks, failed-instance checks, configured Free CPU limit checks and all account-wide resource reserves enforced.
- Updated the adaptive Cron recovery path: observe mode still requires one exact successful Cron request, zero errors and matching p95/p99.9 values; it defers only the below-10-ms acceptance threshold. Strict mode retains the original threshold.
- Configured the production release preflight to use observe mode. A measured over-target old-version result is now a notice and permits an otherwise-safe repair-forward candidate to deploy.
- Kept post-deployment CPU acceptance strict by default. The candidate must be assessed using natural production Cron and Workflow-step evidence after deployment.
- Automatic rollback remains disabled.

## Exact-head checks

Five GitHub Actions checks have been created for this candidate head:
- Rusty source CI — pending.
- Fast PR feedback — pending.
- First-pass writing regression — in progress.
- Independent Cron wake watchdog — pending.
- Offline CPU profile — queued.

No result is claimed yet. The new code and tests remain unverified until all required checks complete successfully on this exact head.

## Production status

No Worker deployment or live Cloudflare operation was performed. No production CPU result is available for this candidate. Offline CPU profiles remain supporting evidence only; actual CPU acceptance begins after separately authorised deployment and natural production heartbeats.

The independent D1 pre-execution admission and account-wide Insights completeness release gates remain open. PR #1611 remains draft/unmerged.
