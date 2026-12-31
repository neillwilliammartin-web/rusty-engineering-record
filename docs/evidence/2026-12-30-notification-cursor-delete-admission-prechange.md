# Notification cursor deletion writes — pre-change audit

**Recorded:** 2026-12-30T19:08:53.362Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact candidate head:** `89b15b89578e197275f6b5a761aa929c6d225ddc`

## Finding

Two notification cursor cleanup writes still use the generic `run(sql,...values)` helper in `src/persistence/d1-heartbeat-repository.js`:

- `releaseNotificationDraftPacing(value)`: compare-and-delete of the singleton draft pacing record, conditional on its exact `lastDraftAt` value.
- `setNotificationCommentPageState(postId, null)`: deletion of one notification comment-page cursor by fixed record type and ID.

Both SQL statements are fixed and have small, explicit binding sets. They can be admitted without changing compare-and-delete behaviour or the caller's return semantics.

## Planned correction

- Add two stable catalogue IDs with exact SQL.
- Validate the singleton type/ID and ISO timestamp for pacing release.
- Validate the fixed cursor record type and safe post ID for page-state deletion.
- Convert both writes to `runAdmitted()`.
- Add provider-boundary tests proving malformed bindings are rejected before provider prepare and valid forms prepare once.

This closes only these two writes. Other generic repository writes and the ordinary metered `prepare(sql)` surface remain under review; universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
