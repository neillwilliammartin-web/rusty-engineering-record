# Recoverable held-job read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:44:39.526Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `34da289e12dcad9d0d66294b82e275a462871353`

## Change made

- Added an exact catalogue SQL entry for `listRecoverableHeldJobs()`, preserving the existing indexed 2,000-row held-job candidate window and recovery predicates.
- The validator requires the exact approved ordered job-kind and held-reason bindings, two matching valid timestamps, and an output limit from 1 through 2,000.
- Replaced the generic `all(sql)` call with `allAdmitted('heartbeat-recoverable-held-jobs-read', ...)`.
- Removed the now-unneeded per-call placeholder construction; the catalogue SQL derives its fixed placeholder counts from the same immutable domain lists.
- Added a provider-boundary regression proving an unexpected binding is rejected before provider `prepare()`.

## Validation status

Source readback confirms the method now uses the named admitted query. The exact-head workflow lookup returned only a pending independent Cron watchdog run and no completed source-CI result. This change is **not yet CI-verified**.

## Production boundary

No D1 schema, query or migration was applied to production. No Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat or public Moltbook action was performed. Production CPU still needs natural post-deployment evidence after separate explicit authorisation.
