# Workflow governor wrapper regression — post-change record

**Recorded:** 2026-12-30T19:34:38.610Z UTC  
**PR:** #1611  
**Code-bearing commit:** `e33c5c83454cd84dd56dfda3dded34b7c2134a18`

## Change

- Exported the small Workflow-step daily-governor metered-wrapper factory for direct provider-boundary testing.
- Added a regression test using the exact daily-governor latest-snapshot SQL.
- The test supplies a deliberately altered `LIMIT 2` SQL variant and asserts it is rejected before the fake provider's `prepare()` call.
- It then supplies the exact SQL with the valid snapshot record type and key, and asserts the provider prepares exactly once.
- No SQL template, binding, governor decision, accounting, reservation, schedule or production behaviour was changed.

This specifically tests the additional metered-wrapper catalogue defence in depth. The governor repository's own local catalogue validation remains in place.

## Exact-head workflow state

At the time of this record, all five workflows had started for exact head `e33c5c83454cd84dd56dfda3dded34b7c2134a18`:
- Rusty source CI: pending.
- Rusty fast PR feedback: in progress.
- Independent Cron wake watchdog: pending.
- First-pass writing regression: in progress.
- Offline candidate CPU profile: in progress.

No passing result is claimed until each completes successfully on this exact head.

## Production CPU boundary

The regression verifies SQL admission only. It says nothing about Cloudflare CPU milliseconds. Real CPU effectiveness still requires a separately authorised Worker deployment and natural production :15/:45 heartbeat plus direct Workflow-step CPU observations against the strict below-10-ms target.

No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed. PR #1611 remains draft, open, unmerged and undeployed.
