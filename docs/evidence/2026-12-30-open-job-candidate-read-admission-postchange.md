# Open-job candidate read admission — post-change evidence

**Recorded:** 2026-12-30T19:17:16.975Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact source-and-test head:** `364c47485a2b3c5173aa1453692f445c7759e006`

## Change made

`listOpenJobs(limit)` now uses the fixed catalogue query `heartbeat-open-jobs-read` through `allAdmitted()`. The SQL preserves the indexed 5,001-row candidate window, queued/deferred selection, held/completed public-action recovery predicates, fresh-before-recovery ordering within priority and the final bounded result limit.

The catalogue validator requires the exact five entries from `RECOVERABLE_HELD_JOB_REASONS` and a safe integer result limit from 1 to 2,000. The separate bounded-candidate sentinel remains in place before the main query.

## Regression added

A provider-boundary test rejects an unknown recovery reason, zero, 2,001 and a fractional result limit before provider `prepare()`. The valid fixed query is confirmed to prepare exactly once.

## Validation status

This change is present on the exact source-and-test head above. Required GitHub Actions must finish against the current PR head before this change is called test-passed.

Other generic D1 reads/writes remain, and ordinary metered `prepare(sql)` is still exposed. Universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Offline CPU profiling is not Cloudflare production CPU evidence; the CPU fix still needs authorised deployment and observation of natural production heartbeats.
