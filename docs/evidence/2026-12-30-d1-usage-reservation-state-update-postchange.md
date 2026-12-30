# Usage-reservation state updates — post-change evidence

**Recorded:** 2026-12-30T18:34:45Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `e4568009330865044dfc957fee3898719f6483b8`

## Change

- Added exact catalogue IDs for settlement and marking a usage reservation as uncertain.
- Added strict validation for non-negative finite actual usage, allowed usage-source values, valid timestamps and safe reservation IDs.
- Added `runAdmitted()` so these writes are admitted by query ID and bindings before provider `prepare()`.
- Replaced the generic `run(sql,...values)` calls in `settleUsage` and `markUsageUncertain`.
- Added provider-boundary tests for negative usage, invalid usage source and malformed timestamp. Existing repository tests continue to exercise normal settlement/state transitions.

## Validation status

The reviewed source/test head is `e4568009330865044dfc957fee3898719f6483b8`. The exact-head pull-request workflow lookup returned no runs at this checkpoint. This change is **not yet CI-verified**.

## Remaining blockers

Generic `all` and `run` paths remain throughout the heartbeat repository, including day-wide ledger aggregates, recovery scans and notification processing. The D1 wrapper still allows legacy generic `prepare(sql)` and `batch()` for unmigrated callsites. Universal default-deny admission remains incomplete.

The offline CPU profile cannot prove production CPU. Production Cron and direct Workflow-step CPU p95/max must be measured from natural production operation after a separately authorised deployment. PR #1611 remains draft/open/unmerged/undeployed.

No live Cloudflare API call, production D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
