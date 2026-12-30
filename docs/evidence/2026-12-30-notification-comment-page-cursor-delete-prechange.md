# Notification comment-page cursor delete — pre-change audit

**Recorded:** 2026-12-30T19:09:11.286Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact candidate head:** `99a20fa8aa47d98af43b25d30905e815a082ba1f`

## Finding

`setNotificationCommentPageState(postId, null)` deletes one `notification_comment_page_cursor` runtime record using the generic `run(sql,...values)` helper. That helper calls `db.prepare(sql)` directly, bypassing the query catalogue.

The statement is fixed and has two bindings: the record type and a validated post ID. It can be admitted without changing delete semantics.

## Planned correction

- Add a fixed SQL constant and stable catalogue ID for this exact delete.
- Validate exactly two bindings, the required record type and a valid runtime-record ID before provider prepare.
- Route the delete through `runAdmitted()`.
- Add provider-boundary tests proving a wrong record type and invalid IDs fail before provider prepare, while a valid delete prepares and runs exactly once.
- Preserve the existing boolean return and null-state behaviour.

This is one narrow write-path correction. The remaining generic read/write helpers and ordinary metered `prepare(sql)` surface still prevent any claim of universal D1 admission.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
