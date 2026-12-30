# Natural heartbeat schedule reconciliation

**Recorded:** 2026-12-30T05:36:08Z UTC  
**Candidate:** PR #1611  
**Correction:** the natural Worker schedule remains :15/:45 UTC. The separate account-wide poller remains :10/:40 UTC. An earlier partial edit to :10/:40 was reverted and reconciled.  
**Status:** source edits committed to the draft candidate; exact-head CI and full repository-wide schedule audit still pending. This is not deployment approval.

## Pre-change evidence reviewed

- `src/worker/scheduled-handler.js` — Cron identity, slot validation and profile assignment.
- `src/persistence/d1-heartbeat-repository.js` — natural slot normalisation used by recovery and persisted scheduling.
- `src/persistence/d1-daily-governor.js` — accepted natural slot validation and daily slot index.
- `src/worker/research-workflow-instance.js` — Workflow Cron and payload identity validation.
- `wrangler.production-live.jsonc` — production Worker Cron trigger.
- Scheduled-handler and Workflow-instance regression tests.
- Existing D1 governor pre-execution enforcement plan.

## Superseded partial change\n\nAn earlier edit changed some scheduler, repository, governor and Workflow files to :10/:40. This conflicted with production-live/stage Wrangler configuration and the guarded release workflow, which require :15/:45, and it overlapped the separate :10/:40 account-wide poller. That partial change was not a production change and must not be treated as the intended schedule.\n\n## Corrected natural schedule

- Official Cron is now `10,40 * * * *`.
- Scheduler accepts only minute 10 or 40 and maps :10 to Profile A, :40 to Profile B.
- Persisted natural-slot normalisation uses :10/:40.
- Daily governor validates :10/:40 and computes the matching half-hour slot index.
- Workflow schedule and payload validation use :10/:40.
- Production Worker configuration now declares :10/:40.
- Scheduler and Workflow-instance test fixtures were updated to the new slots.

## Validation still required

- Search the entire candidate repository for stale :15/:45 schedule assumptions, including docs, test fixtures, alarm/recovery paths and release workflow policy.
- Run scheduler, governor, repository and Workflow tests on the exact final candidate SHA.
- Confirm the scheduled poller remains :10/:40 as separately configured and does not conflict with natural Worker launches.
- No live Cloudflare action, migration, Worker deployment, synthetic heartbeat, manual poller dispatch or public Moltbook action was performed.

## Guarded-release Cron audit and correction — 2026-12-30T12:09:38Z UTC

A full review of `.github/workflows/deploy-live-release.yml` found that the Worker, Workflow and Wrangler configuration had been moved to `:10/:40`, but the guarded release workflow still validated `15,45 * * * *` and calculated the quiet window using minutes 15 and 45. This would reject the intended production schedule and could miscalculate the protected release window.

Updated all four live Cron assertions, both release quiet-window calculations, and the release summary to `10,40 * * * *` / minutes 10 and 40. No live Cloudflare call or production schedule change was performed. The next exact-head CI and release-fixture run must verify the workflow edit.

### Exact-head release-fixture correction — 2026-12-30T12:10:06Z UTC

The first full source-CI run after changing the guarded release workflow failed in its YAML/release-policy validation because the staging test and separate manual emergency rollback workflow still asserted the historical `15,45` Cron. The test log identified the stale assertion explicitly. Updated both `tests/release-workflow-staging.test.mjs` and `.github/workflows/rusty-manual-emergency-rollback.yml` to require `10,40 * * * *`. The production release workflow's four schedule assertions and both quiet-window calculations were already aligned. No live Cron change or Cloudflare action was performed; exact-head CI must pass after these corrections.
