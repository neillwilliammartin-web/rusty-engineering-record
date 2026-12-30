# Obsolete heartbeat-event batch catalogue entries — pre-change audit

**Recorded:** 2026-12-30T19:27:18.908Z UTC  
**PR:** #1611  
**Reviewed head:** `0f6c785450fa69c8568637237f9f39c5c15e2c32`

## Finding

The live `recordHeartbeatEvents()` implementation no longer generates one-to-18-row INSERT SQL. It serialises each bounded chunk (maximum 18 events) into a JSON array and executes the fixed `HEARTBEAT_EVENTS_BULK_INSERT_SQL` through the admitted query ID `heartbeat-events-bulk-insert`. Its payload is validated by `validHeartbeatEventBulkInsertBindings`.

The catalogue still contains an unused family of 18 generated SQL entries named `heartbeat-event-batch-insert-1` through `heartbeat-event-batch-insert-18`, together with `validHeartbeatEventBatchWriteBindings`. A test added for that unused family tests a path that production code does not execute.

This stale family is redundant and makes the earlier batch-insert post-change note misleading. The actual fixed JSON bulk-insert path is already admitted and is the live path.

## Planned cleanup

- Remove the unused 18-entry generated SQL family and its now-unused validator.
- Remove only the test that targets those unreachable entries.
- Preserve the fixed JSON bulk-insert SQL, its validator, 18-event chunking, 100-event method ceiling, conflict behaviour, admitted readback and exact saved-row confirmation.
- Run exact-head tests/workflows before accepting the cleanup.

No SQL used by the live path, database schema, public behaviour or production resource is intended to change. No live Cloudflare call, production D1 query/migration, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
