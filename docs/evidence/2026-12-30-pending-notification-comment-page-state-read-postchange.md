# Pending notification comment-page state read — post-change evidence

**Recorded:** 2026-12-30T19:07:11.623Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact code-and-test head:** `b5dbe2de9a4022762669deb4d51946ef35d46cbd`

## Change made

The fixed pending notification comment-page state read now has catalogue ID `heartbeat-pending-notification-comment-page-states-read` and a fixed SQL constant. Its catalogue validator requires exactly two bindings: record type `notification_comment_page_cursor` and a safe integer limit from 1 through 500.

`listPendingNotificationCommentPageStates(limit)` now uses `allAdmitted()` instead of the generic `all(sql,...values)` helper. The JSON retry filter, ascending update-time/record-ID order and returned row mapping are unchanged.

## Regression added

A provider-boundary test rejects a wrong record type, zero, 501 and a fractional limit before provider `prepare()`. It then confirms the valid bounded query prepares exactly once.

## Validation status

The source and test changes are committed on the exact head above. GitHub Actions had not yet reported runs for this head when this evidence was recorded; therefore this change is **not yet marked test-passed**. The next step is to obtain the five required checks against this exact head and inspect any failures.

This closes one bounded read path only. Other generic `all`, `run` and `firstBounded` call sites remain, and universal D1 pre-execution admission remains a release blocker.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
