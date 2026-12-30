# Daily usage-reservation window read — post-change checkpoint

**Recorded:** 2026-12-30T18:51:54.540Z UTC  
**PR:** #1611  
**Source/test commit:** `3603cc3f3f2198a68b5ea92118972a04c6dcd4af`

## Change made

- Added fixed catalogue SQL `heartbeat-daily-usage-reservation-window-read`.
- Required exactly one canonical real UTC day before provider prepare.
- Routed `assertDailyUsageReservationWindow()` through `allAdmitted()` instead of the generic SQL helper.
- Kept the existing index hint, 1,001-row overflow sentinel, 513-character chain prefix, maximum chain depth of three, once-per-day cache and all fail-closed validation unchanged.
- Added provider-boundary tests for an impossible calendar date, a timestamp instead of a day, and an actual embedded NUL; added a positive valid-day preparation test.

## Validation status

Source and test readback completed. No exact-head CI result has yet been confirmed for this commit. The change is not validated until required workflows pass on the exact branch head.

## Production boundary

No production D1 access, migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU acceptance remains a post-deployment natural-operation measurement.
