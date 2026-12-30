# Public-action intent history admission — post-change checkpoint

**Recorded:** 2026-12-30T18:29:37Z UTC  
**PR:** #1611  
**Source commit:** `123fe612ebbbd55f34d83eddaaea1c764d27beb5`  
**Test commit / reviewed branch head:** `c054778c7f661e0f74ca7c43fb10efe1aaa349ce`

## Change made

- Added catalogue ID `heartbeat-public-action-intent-history-read` for the exact parent/attempt history query.
- Forced the already-deployed `idx_rusty_runtime_parent` index, whose historical definition is `(record_type,parent_id,attempt_number)`.
- Validated the exact record type, safe parent ID and fixed 1,001-row MAX+1 limit before provider preparation.
- Routed the history read through `allAdmitted()`.
- Added a provider-boundary regression for an invalid 1,002-row limit and an integration query-plan test for the parent/attempt index with no temporary ORDER BY sort.
- Preserved the 1,000-row accepted maximum, 1,001-row overflow rejection and retry ordering.

## Validation status

No workflow result is yet recorded for this new branch head. The added tests and source change remain **unverified** until exact-head CI runs and passes. The earlier green checks do not validate these later commits.

## Remaining blockers

- Generic heartbeat `all(sql)`, `run(sql)` and `firstBounded(sql)` helpers remain available and are used by other operations.
- Generic D1 `prepare(sql)` and `batch()` remain available in the metered wrapper; universal deny-before-execution admission is incomplete.
- Other stale-run recovery joins and SQL shapes still need exact source/index/cardinality proofs and catalogue admission.
- Account-wide Insights completeness remains unverified because the provider watermark is absent.
- Production Cron and direct Workflow-step CPU p95/max remain unknown. Offline profiling is not a substitute; only a separately authorised deployment followed by natural production observations can establish live CPU acceptance.

No production Cloudflare API call, D1 query/write/migration, Worker deployment, Workflow dispatch, schedule mutation, synthetic heartbeat, challenge replay or public Moltbook action was performed.
