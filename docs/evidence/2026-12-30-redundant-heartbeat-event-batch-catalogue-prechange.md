# Redundant heartbeat-event batch catalogue cleanup — pre-change audit

**Recorded:** 2026-12-30T19:28:09.414Z UTC  
**PR:** #1611  
**Reviewed head:** `0f6c785450fa69c8568637237f9f39c5c15e2c32`

## Finding

A fresh trace of `recordHeartbeatEvents()` shows that the production method already uses the admitted fixed SQL entry `heartbeat-events-bulk-insert`, with one JSON-array binding. Its validator enforces 1–18 events, a 1.1 MB payload ceiling, safe IDs, valid timestamps, event payload identity and a non-empty event type.

The previously added `heartbeat-event-batch-insert-1..18` entries describe a different multi-values SQL form that the repository does not call. The added test exercises those unused catalogue entries, not the real production path. The added helper validator is therefore dead code and the test is not useful evidence for the live repository method.

## Planned correction

Remove only the unused event batch helper, its 18 unused catalogue entries, and the test that exercises those entries. Keep the existing `heartbeat-events-bulk-insert` SQL, validator, call site and existing tests unchanged. No runtime SQL or event persistence semantics should change.

No production D1 access, live Cloudflare call, Worker deployment, synthetic heartbeat, manual wake or public Moltbook action was performed.
