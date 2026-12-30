# Shared comment-reply budget snapshot read — post-change evidence

**Recorded:** 2026-12-30T19:19:17.692Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact source-and-test head:** `a211cf64decd48c5945c259c235ff08e7f7c8c36`

## Change made

`getSharedCommentReplyBudgetSnapshot(at)` now uses fixed catalogue query `heartbeat-shared-comment-reply-budget-snapshot-read` through `firstAdmitted()`. The exact four-binding aggregate SQL was moved into a fixed constant without changing its two-ledger union, status handling, profile attribution or aggregation. The validator requires all four bindings to be the same valid UTC calendar day.

## Regression added

A provider-boundary test rejects malformed days, a non-existent calendar date and mismatched day bindings before provider `prepare()`. The valid four-binding query is confirmed to prepare exactly once.

## Validation status

This change is present on the exact source-and-test head above. Required GitHub Actions must complete against the current PR head before it is marked test-passed.

Remaining generic D1 paths include the dynamic due-job selector, dynamic usage-reservation write, multi-event insert/readback and other query families. Ordinary metered `prepare(sql)` is still exposed. Universal D1 pre-execution admission remains a release blocker.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Offline CPU profiling is not Cloudflare production CPU evidence; production CPU still requires authorised deployment and natural heartbeat observation.
