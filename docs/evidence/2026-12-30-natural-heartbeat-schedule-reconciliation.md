# Natural heartbeat schedule reconciliation

**Recorded:** 2026-12-30T05:36:08Z UTC  
**Candidate:** PR #1611  
**Change:** source schedule moved from :15/:45 UTC to :10/:40 UTC.  
**Status:** source edits committed to the draft candidate; exact-head CI and full repository-wide schedule audit still pending. This is not deployment approval.

## Pre-change evidence reviewed

- `src/worker/scheduled-handler.js` — Cron identity, slot validation and profile assignment.
- `src/persistence/d1-heartbeat-repository.js` — natural slot normalisation used by recovery and persisted scheduling.
- `src/persistence/d1-daily-governor.js` — accepted natural slot validation and daily slot index.
- `src/worker/research-workflow-instance.js` — Workflow Cron and payload identity validation.
- `wrangler.production-live.jsonc` — production Worker Cron trigger.
- Scheduled-handler and Workflow-instance regression tests.
- Existing D1 governor pre-execution enforcement plan.

## Change applied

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
