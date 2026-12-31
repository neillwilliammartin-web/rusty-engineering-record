# Release workflow heartbeat-boundary regression — post-change evidence

**Recorded:** 2026-12-30T18:33:58Z UTC  
**PR:** #1611  
**Reviewed candidate head:** `cc3ed9a6a20fddd048604bf8c491c73c986a583c`

## Correction made

- Restored both release idle-boundary guards to calculate the next Worker heartbeat at :15 and :45 UTC.
- Left the separate D1 usage poller schedule at :10/:40 UTC unchanged.
- Added a release-workflow regression test that checks both guards calculate :15/:45 and explicitly rejects :10/:40 as their next Worker slot.
- Kept the 90-second before/after safety margin and 30-minute heartbeat cadence unchanged.

## Validation status

A source readback confirms both release guards now use :15/:45. The exact-head pull-request workflow lookup for `cc3ed9a6a20fddd048604bf8c491c73c986a583c` returned no runs at this checkpoint. The new regression test and workflow correction are therefore **not yet CI-verified**.

## Release and CPU status

PR #1611 remains draft, open, unmerged and undeployed. This correction changes only the guarded release workflow source. It does not deploy a Worker or alter the live Cron schedule.

Production CPU acceptance remains unproven until a separately authorised deployment is followed by natural production Cron and direct Workflow-step CPU measurements. Offline Node profiling is supporting evidence only.

No production Cloudflare API call, D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
