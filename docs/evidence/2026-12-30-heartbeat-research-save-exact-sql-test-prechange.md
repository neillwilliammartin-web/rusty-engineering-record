# Research-record fallback exact admitted SQL regression — pre-change audit

**Recorded:** 2026-12-30T19:35:03.630Z UTC  
**PR:** #1611  
**Reviewed head:** `098ac435a005549cbd2c67f8022355cf64f78a22`

## Finding

The source fallback was corrected to pass the exact SQL string returned by local catalogue admission into provider `prepare()`. The existing research-record regression verifies invalid bindings are rejected before provider prepare and that one valid save prepares once, but it does not assert that the provider receives the exact admitted SQL string.

## Planned test-only correction

Extend the existing test to capture the SQL and bindings received at the provider boundary, then compare the SQL to the string returned by `createD1HeartbeatReservationQueryCatalogue().admit('heartbeat-research-record-save', bindings)`. Keep production code and runtime behaviour unchanged.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
