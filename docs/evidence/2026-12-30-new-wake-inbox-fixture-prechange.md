# New-wake inbox test fixture correction — pre-change audit

**Recorded:** 2026-12-30T18:09:07Z UTC
**PR:** #1611
**Reviewed head:** `9ed37d75403fb6b56692a446970e59d667289f4b`
**File:** `tests/unit/heartbeat-engine.test.js`

## Finding

The exact-head offline CPU profile now passes the research timing suites except one continuation test. The test represents a new Profile B wake at :45, but its saved `notificationSyncSummary.wakeSlot` is also :45. Production correctly interprets that as the inbox already having been checked in this same wake and skips a duplicate inbox read. The test expectation of one new inbox read is therefore contradicted by its fixture.

## Planned correction

Keep the new wake at :45 and Profile B, but set the previously saved notification summary's wake slot to the prior :15 wake. This proves that a later natural wake triggers a fresh inbox check while preserving the no-duplicate-read behaviour for repeated steps within one wake.

## Safety

Test fixture only. No runtime logic, production schedule, Cloudflare resource, database, heartbeat, deployment, or public Moltbook action is changed.
