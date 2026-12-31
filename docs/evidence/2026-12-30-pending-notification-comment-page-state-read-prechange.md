# Pending notification comment-page state read — pre-change audit

**Recorded:** 2026-12-30T19:06:47.858Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact candidate head:** `1595d85a0b0eff5e4bd66cfcf583ec70d456a7e3`

## Finding

`listPendingNotificationCommentPageStates(limit)` in `src/persistence/d1-heartbeat-repository.js` uses the generic `all(sql,...values)` helper. That helper calls the provider's `db.prepare(sql)` directly, so the operation bypasses the query catalogue even though its SQL is fixed and the result limit is bounded to 1–500.

The query selects only `notification_comment_page_cursor` records whose JSON `retry` field is 1, ordered by `updated_at` and `record_id`, with the caller-supplied limit.

## Planned correction

- Add a fixed SQL constant and stable catalogue ID for this read.
- Validate exactly two bindings: the required record type and an integer limit from 1 to 500.
- Route the repository call through `allAdmitted()`.
- Add provider-boundary tests proving invalid record type and limits are rejected before provider prepare, and the valid query prepares once.
- Preserve filtering, ordering, result shape and existing limit semantics.

This is a narrow read-path correction. It does not establish universal D1 admission; other generic repository reads and writes remain to be audited and migrated.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
