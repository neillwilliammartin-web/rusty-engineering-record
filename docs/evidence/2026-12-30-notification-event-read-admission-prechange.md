# Notification ID and heartbeat-event reads — pre-change audit

**Recorded:** 2026-12-30T19:05:50.780Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact candidate head:** `3cbb1d48800fc2b61b17afd1a2d352b010dde15a`

## Finding

Three bounded D1 read paths in `src/persistence/d1-heartbeat-repository.js` still use the generic `all(sql,...values)` helper:

1. `getNotificationsByIds(ids)`: input is capped at 1,000 IDs and currently executes dynamic `IN (?,...)` SQL in chunks of at most 90 IDs.
2. `getNotificationCommentPageStates(postIds)`: input is deduplicated and capped at 500 IDs, then uses dynamic `IN (?,...)` SQL in chunks of at most 90 IDs.
3. `listHeartbeatEvents(heartbeatId, limit)`: parent-scoped read with a validated limit of 1–2,000 and stable chronological ordering.

The first two can use the existing `json_each(?)` pattern already used by the admitted jobs-by-IDs query, removing variable SQL text while retaining the 90-ID statement bound. The third is a fixed SQL template.

## Planned correction

- Add three stable catalogue IDs.
- Validate JSON ID arrays with a maximum of 90 elements and safe runtime-record IDs.
- Validate the heartbeat ID and event result limit before provider prepare.
- Convert the three call sites to `allAdmitted()`.
- Add provider-boundary regressions proving malformed IDs and limits fail before provider prepare, and valid forms prepare once.

This closes only these three bounded reads. Other generic reads/writes and the ordinary metered `prepare(sql)` surface remain under review; universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
