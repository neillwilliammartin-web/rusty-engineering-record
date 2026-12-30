# Bounded post-slot and pending-notification reads — pre-change audit

**Recorded:** 2026-12-30T19:04:28.109Z UTC  
**PR:** #1611  
**Reviewed branch head:** `8f6a147ad767b2282ff744fa4aba0b250a32abc6`

## Finding

Three bounded read paths in `src/persistence/d1-heartbeat-repository.js` still use the generic `all(sql,...values)` helper, which calls `db.prepare(sql)` directly instead of validating a catalogue query ID before provider prepare:

1. `listPostSlots(localDate)`: day-scoped post-slot read, fixed 2,000-row maximum.
2. `listPendingNotifications(limit)`: pending notification read, caller limit bounded to 500.
3. `listPendingNotificationsWithJobs(limit)`: pending notification/reply-job join, caller limit bounded to 500.

The SQL templates are fixed and the result windows are already bounded, so they can be admitted without changing their query shape or result semantics.

## Planned correction

- Add three stable query IDs with exact SQL templates.
- Validate the UTC day for post-slot reads and integer limits 1–500 for both notification reads.
- Convert all three call sites to `allAdmitted()`.
- Add provider-boundary tests proving malformed day/limit values are rejected before provider prepare and repository tests confirming each query still returns its expected rows.

This closes only these three read paths. Other generic reads and writes remain a separate universal-admission blocker.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
