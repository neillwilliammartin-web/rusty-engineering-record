# Heartbeat event bulk SQL shape regression — pre-change audit

**Recorded:** 2026-12-30T19:30:13.041Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

The existing 26-event repository regression verifies that `recordHeartbeatEvents()` saves all rows and reads them back, but it does not assert the actual insert SQL shape. The provider-boundary test validates the JSON binding, while the repository test should also prove the live method executes the fixed `json_each(?)` insert in two bounded chunks (18 + 8), rather than silently reverting to variable tuple SQL.

## Planned correction

Add a query-capture assertion to the existing 26-event repository regression:
- capture SQL prepared by the fixture database;
- require exactly two heartbeat-event bulk insert statements;
- require each to use `json_each(?)` and idempotent conflict handling;
- retain the existing exact saved-row and history assertions.

This is test-only and does not change production SQL or runtime behaviour.
