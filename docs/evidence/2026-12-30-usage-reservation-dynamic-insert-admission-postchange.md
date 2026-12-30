# Dynamic usage-reservation insert admission — post-change record

**Recorded:** 2026-12-30T19:24:31.734Z UTC  
**PR:** #1611  
**Code-bearing commit:** `3e7362be5a03fd84a4bfab2b57be506d3b25019e`

## Change

- Replaced inline dynamic SQL construction in `reserveUsage()` with one shared SQL builder used by both the repository method and the catalogue.
- Registered all 12 reachable shape combinations: chain depth 1–3, legacy community accounting enabled/disabled, and shared comment-reply guard enabled/disabled.
- Binding validation checks the safe reservation ID, bucket, JSON chain array, chain depth/order/uniqueness, positive estimate, owner ID, real UTC day, matching timestamps, cap bucket/limit pairs, legacy day and shared-guard day/estimate/limit values.
- The final write now uses `runAdmitted()`, preserving the atomic `INSERT ... SELECT ... WHERE NOT EXISTS` cap check and optional shared-comment guard.
- Added provider-boundary tests covering all 12 variants and rejecting an invalid chain before provider prepare.

## Validation state

The code and tests are committed. Exact-head Source CI and offline CPU profile were queued/pending at the time of this record. No passing result is claimed until those workflows finish on this exact head.

## Remaining generic heartbeat calls

The remaining generic helper calls are the three fresh/recovery due-job selector variants. Those still need exact SQL catalogue admission. The heartbeat-event batch INSERT and usage-reservation INSERT are now admitted; the event readback and usage aggregate reads are also admitted.

## Production CPU

This is not production CPU evidence. The production CPU question still requires authorised deployment and observation of natural Cron and direct Workflow-step CPU. No live Cloudflare API call, production D1 query, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
