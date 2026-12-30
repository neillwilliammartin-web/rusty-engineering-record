# D1 job-candidate sentinel admission — post-change checkpoint

**Recorded:** 2026-12-30T18:28:34Z UTC  
**PR:** #1611  
**Source commit:** `b0365a1bab175ff758dbd3ef681af33a693544e2`  
**Test commit / reviewed branch head:** `df26c470a073ac7773924440da9babda0ac741ad`

## Change made

- Added the fixed `heartbeat-job-candidate-window-read` catalogue entry for the existing indexed job-history sentinel query.
- Restricted its only accepted binding to exactly 5,001 rows (the existing 5,000-row maximum plus one overflow sentinel).
- Changed `assertBoundedJobCandidateSet()` to use `allAdmitted()`, so the production metered wrapper validates the query ID and binding before provider preparation.
- Added a provider-boundary test that rejects 5,002 before provider `prepare()`, plus a repository test asserting the exact indexed SQL and 5,001 binding.
- Preserved the existing overflow behaviour, index, 5,000-row ceiling and job selector logic.

## Validation status

At the time of this record, exact-head workflow lookup for `df26c470a073ac7773924440da9babda0ac741ad` returned no runs for either `pull_request` or `push`. The new test and source slice are therefore **not yet CI-verified**. Do not count this change as passed until checks run on this exact head.

## Remaining blockers

- The heartbeat repository still contains generic `all(sql)`, `run(sql)` and `firstBounded(sql)` helpers that bypass query-ID admission.
- The usage-meter wrapper still permits generic `prepare(sql)` and `batch()`; universal deny-before-execution admission is not complete.
- Other D1 repositories still require full query-shape, binding, index and cardinality review.
- Account-wide Insights completeness remains unverified because the provider watermark is absent.
- Production Cron and direct Workflow-step CPU p95/max remain unknown. Offline Node profiling is not a substitute; actual CPU acceptance requires a separately authorised deployment followed by natural production observations.

No production Cloudflare API call, D1 query/write/migration, Worker deployment, Workflow dispatch, schedule mutation, synthetic heartbeat, challenge replay or public Moltbook action was performed.
