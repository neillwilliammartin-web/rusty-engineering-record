# Usage-reservation primary-key reads — post-change evidence

**Recorded:** 2026-12-30T18:32:53Z UTC  
**PR:** #1611  
**Reviewed candidate head:** `2194cec9d0acca486b1d14b5cd4708adb4af6d77`

## Change

- Added exact catalogue IDs for reservation lookup by primary ID, reservation lookup for a public action, and pending reservation revalidation by ID/job/bucket/status.
- Validators enforce bounded non-empty IDs, the only two permitted public-comment buckets, and the exact `pending` state.
- Converted the public-action preparation, start revalidation, usage settlement and uncertain-state paths from generic `firstBounded(sql)` calls to `firstAdmitted(queryId,...)`.
- Normalised the former no-LIMIT primary-key read to explicit `LIMIT 1`; lookup semantics remain one row at most.
- Added provider-boundary tests proving malformed IDs, unsupported buckets and invalid states are rejected before provider `prepare()`. The NUL-ID fixture was corrected to contain an actual NUL escape rather than a literal backslash sequence.

## Validation

The exact candidate head is `2194cec9d0acca486b1d14b5cd4708adb4af6d77`. At the time of this record, GitHub's exact-head pull-request workflow lookup returned no runs. Therefore this source/test slice is **not yet CI-verified**. Do not count it as passed until exact-head CI completes.

## Remaining D1 and release blockers

- Generic `firstBounded`, `all` and `run` calls remain in the heartbeat repository, including bounded-window and day-ledger operations that require separate query-cost proofs.
- Generic provider `prepare(sql)` and `batch()` remain available for unmigrated callsites. Universal default-deny admission is not complete.
- Research/community repositories and Worker/Workflow direct D1 paths still require a full closed-catalogue audit.
- Account-wide D1 Insights completeness is still unproven because the provider supplies no documented ingestion-complete watermark.
- Production CPU p95/max remains unknown. The only conclusive CPU acceptance test is after a separately authorised deployment, using natural production Cron and direct Workflow-step observations. Offline Node profiles are not Cloudflare CPU evidence.

PR #1611 remains draft, open, unmerged and undeployed. No live Cloudflare API call, production D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
