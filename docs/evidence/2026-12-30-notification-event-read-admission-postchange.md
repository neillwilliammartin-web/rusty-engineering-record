# Notification ID and heartbeat-event read admission — post-change evidence

**Recorded:** 2026-12-30T19:06:23.186Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `333c479b0856f2ce74ae85e5553279bac72d2b16`

## Change verified

Three more bounded D1 reads in `src/persistence/d1-heartbeat-repository.js` now use fixed catalogue SQL and `allAdmitted()`:

- `getNotificationsByIds(ids)`: now binds a JSON ID array through `json_each(?)`; preserves the 1,000-input cap and chunks of at most 90 IDs.
- `getNotificationCommentPageStates(postIds)`: now binds a JSON ID array through `json_each(?)`; preserves deduplication, the 500-ID cap, 90-ID chunks and caller-order restoration.
- `listHeartbeatEvents(heartbeatId, limit)`: now uses a fixed parent-scoped query; preserves the 1–2,000 limit, ascending creation-time/ID ordering and cache behaviour.

Catalogue validators reject invalid/control-character IDs, the wrong cursor record type, arrays over 90 IDs, and invalid heartbeat-event limits before provider prepare.

## Regression coverage

A provider-boundary regression verifies invalid bindings cause zero provider `prepare()` calls, and each of the three valid query shapes prepares once.

## Remaining release blocker

This is a narrow admission improvement, not universal D1 admission. The heartbeat repository still has other generic `all`, `run` and `firstBounded` calls, including dynamically assembled job-list, action-history, reservation, usage-summary and heartbeat-event write/readback SQL. The metered database wrapper still exposes ordinary `prepare(sql)`. These paths must be inventoried and admitted or replaced with fixed, bounded query forms before claiming universal pre-execution enforcement.

The prior stale-run action-intent recovery change also adds global 2,001-row sentinels for owner and intent-result windows, and returns overflow without releasing the lease. Its exact-head regression is present; the full workflow results must still be checked against the latest candidate head.

## Validation boundary

No CI result is claimed for this exact head at the time of this record. Re-run and inspect all required workflows against the exact candidate head. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling remains development-only. Production CPU acceptance must be measured from natural Cloudflare heartbeats after a separately authorised deployment. PR #1611 remains draft and undeployed.
