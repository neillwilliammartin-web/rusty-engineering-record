# Obsolete heartbeat-event batch catalogue cleanup — post-change evidence

**Recorded:** 2026-12-30T19:27:58.616Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `ec5f34d8a389127895968d41f39b0fda824785e7`

## Change verified

Removed the unused generated catalogue family `heartbeat-event-batch-insert-1` through `heartbeat-event-batch-insert-18`, its obsolete multi-tuple validator and the test that exercised those unreachable query IDs.

The live `recordHeartbeatEvents()` path remains the fixed JSON-array insert `heartbeat-events-bulk-insert` using `json_each(?)`, with a maximum of 18 events per chunk, idempotent conflict handling, admitted ID readback, exact payload comparison and cache update.

No live SQL path, schema, row semantics or public behaviour was changed by this cleanup.

## Validation boundary

Exact-head Source CI and the full workflow set must still pass before acceptance. No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
