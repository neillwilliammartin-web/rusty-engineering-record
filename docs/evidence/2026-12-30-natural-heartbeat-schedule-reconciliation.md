# Natural heartbeat schedule reconciliation

**Recorded:** 2026-12-30T05:36:08Z UTC  
**Candidate:** PR #1611  
**Original finding (superseded by the final reconciliation below):** the natural Worker schedule was :15/:45 UTC while the account-wide poller was :10/:40 UTC. The final approved candidate schedule is now :10/:40 UTC for the Worker, Workflow, poller, watchdog and release checks.  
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

## Final cross-component schedule audit — 2026-12-30T12:15:57Z UTC

The follow-on source review found additional stale :15/:45 assumptions in the independent Cron watchdog, social-pulse monitoring, heartbeat engine's profile/continuation selection, and their tests/benchmark fixtures. Updated those components to :10/:40 and recorded the corrections in the candidate history. The old opening status line is explicitly marked superseded; the chronology of the original discovery and failed intermediate checks is retained below for auditability.

The current candidate head still requires exact-SHA source CI, fast feedback, writing regression, watchdog and offline CPU profile. This remains a code/config-only change. Production Cron remains unchanged until a separately authorised guarded release.

### Runtime profile regression correction — 2026-12-30T12:21:26Z UTC

The offline CPU-profile suite exposed two remaining persistence/runtime fixtures still using :15/:45 as natural Worker slots. The alternating research-profile test expected Profile A at :15, and the first-pass metrics persistence test scheduled at :15. Updated those natural-slot fixtures to :10/:40. Notification-inbox Cron fixtures were aligned at the same time. Other :15/:45 timestamps that are event times, not natural schedule slots, were deliberately left unchanged. This is test-only; no live schedule or public activity was touched.

### Operation-mode timetable correction — 2026-12-30T12:25:26Z UTC

The next offline profile run exposed a remaining core scheduler mismatch: `src/application/operation-mode.js` still accepted every quarter-hour and generated the first post-midnight wake at :15, while the Worker, Workflow, governor and profile-pacing layers had moved to :10/:40. This caused otherwise valid :10 scheduled wakes to return `wait-for-normal-slot`.

Corrected the operation-mode scheduler to accept only :10 and :40, calculate the next 30-minute slot, and resume after daily resource lock at 00:10. Updated operation-mode regression fixtures accordingly. This is a candidate-only source/test change; production Cron and live state remain unchanged. Exact-head CI must pass after the fix.

## Final owner-approved resolution — 2026-12-30T18:03:31.690Z UTC

**This section supersedes the earlier “final approved candidate schedule” statements above.** The natural Worker and durable Workflow remain at :15/:45 UTC, Profile A at :15 and Profile B at :45. The separate account-wide D1 Insights poller remains at :10/:40 UTC. The poller is not the Worker watchdog and does not define heartbeat identity.

The candidate-only restoration is detailed in `docs/evidence/2026-12-30-natural-worker-schedule-restoration-postchange.md`. All runtime schedule gates and production/staging config now agree on :15/:45; the poller cadence is unchanged. No live Cloudflare or production action occurred. Exact-head validation is still required.
