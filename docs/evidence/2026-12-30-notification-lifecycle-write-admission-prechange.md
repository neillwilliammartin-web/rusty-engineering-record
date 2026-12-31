# Notification lifecycle update writes — pre-change audit

**Recorded:** 2026-12-30T19:10:07.456Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate branch:** `fix/rusty-d1-governor-20261230`

## Finding

Three fixed notification lifecycle updates still use the generic `run(sql,...values)` helper in `src/persistence/d1-heartbeat-repository.js`:

1. `linkNotificationReplyJob`: conditionally links a saved notification-reply job to a pending notification, preserving the compare-and-set checks that prevent linking acknowledged, retired, expired or differently linked notifications.
2. `retireNotification`: transitions a pending, unacknowledged, unlinked notification to retired, with the existing terminal-state predicates.
3. `acknowledgeNotification`: marks a notification acknowledged only while its acknowledgement timestamp is still null.

Each statement has a fixed SQL shape and small binding set. They can be admitted without changing the existing state-transition predicates or readback/conflict handling.

## Planned correction

- Add one stable catalogue ID for each fixed update.
- Validate JSON-object payloads, timestamps and notification/reply IDs before provider prepare.
- Convert the three writes to `runAdmitted()`.
- Add provider-boundary tests proving malformed bindings fail before provider prepare and valid forms prepare once.

This closes only these three notification writes. Other generic writes and the ordinary metered `prepare(sql)` surface remain under review; universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
