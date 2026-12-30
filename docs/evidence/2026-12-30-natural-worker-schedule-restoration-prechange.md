# Natural Worker schedule restoration — pre-change audit

**Recorded:** 2026-12-30T17:53:29.233Z UTC
**PR:** #1611
**Reviewed head:** 7cce9a6f34d665222de9d631196db31c7aa9297e
**Decision applied:** retain the existing natural Worker schedule at :15/:45 UTC; keep the separate account-wide D1 Insights poller at :10/:40 UTC.

## Source-of-truth evidence

- Current canonical `main/AGENTS.md` states production Cron is `15,45 * * * *`, Profile A at :15 and Profile B at :45, and prohibits ordinary Cron changes.
- Current main production/release instructions and `wrangler.production-live.jsonc` retain `15,45 * * * *`.
- The candidate's earlier `docs/evidence/2026-12-30-worker-cron-schedule-alignment.md` explicitly identified the Worker/poller collision and planned :15/:45 restoration.
- The candidate's later `docs/evidence/2026-12-30-natural-heartbeat-schedule-reconciliation.md` and PR body incorrectly superseded that decision with :10/:40. That later candidate-only change conflicts with the owner's confirmed instruction to retain :15/:45.
- The separate account-wide D1 Insights poller is intentionally scheduled at :10/:40, five minutes before each natural Worker heartbeat.

## Candidate-only schedule changes found

The current candidate moved the Worker and dependent components to :10/:40 in:
- Production and staging Wrangler Cron configuration.
- Scheduled Worker handler and Profile A/Profile B mapping.
- Durable Workflow schedule and payload validation.
- Operation-mode timetable and D1 daily governor slot validation/indexing.
- Persisted heartbeat slot normalisation.
- Independent Cron and Social Pulse watchdog query filters.
- Controlled release Cron assertions and protected quiet-window calculations.
- Manual emergency rollback and Source CI schedule assertions.
- Related scheduler, governor, Workflow, handler, watchdog and benchmark fixtures.

The poller workflow's :10/:40 schedule is separate and is not to be changed.

## Planned correction

Restore the natural Worker/Workflow/governor/watchdog/release schedule and its schedule-specific tests to :15/:45. Preserve the poller at :10/:40. Do not change live Cloudflare Cron, dispatch the poller, deploy, merge or touch production resources. Retain historical timestamps that are not schedule-slot identities.

## Validation

After source and fixture alignment, run exact-head Source CI, fast feedback, first-pass writing, independent Cron watchdog and offline CPU profile. Offline checks do not prove production CPU acceptance or authorise deployment.
