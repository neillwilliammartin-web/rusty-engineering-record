# Release workflow heartbeat-boundary regression — pre-change audit

**Recorded:** 2026-12-30T18:33:30Z UTC  
**PR:** #1611  
**Reviewed branch head:** `fix/rusty-d1-governor-20261230`

## Finding

Both release-workflow idle-boundary guards in `.github/workflows/deploy-live-release.yml` still classify time against the Worker heartbeat boundaries at minute 15 and 45, but their calculated `next_slot` values were changed to minute 10 and 40.

Those 10/40 values belong to the separate account-wide D1 usage poller. The production Worker heartbeat remains `15,45 * * * *`. With the mixed values, the release gate can incorrectly treat the poller boundary as the next heartbeat and calculate the previous heartbeat 30 minutes earlier, weakening the intended no-deploy-within-90-seconds protection around actual Worker Cron starts.

## Planned correction

Restore `next_slot` to minute 15 and minute 45 in both release-workflow guards, leaving the comparison thresholds and 30-minute cadence intact. Keep the D1 poller schedule at 10/40. Add/update a source regression so the release guard explicitly follows the Worker Cron schedule, not the poller schedule.

No production Worker, Cloudflare schedule, Workflow, D1 database or public Moltbook activity is changed by this source-only correction.
