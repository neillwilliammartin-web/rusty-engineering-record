# Metered D1 ordinary prepare bypass — pre-change audit

**Recorded:** 2026-12-30T19:19:59.989Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate head:** `775b69f2911cc10d44dc38275d2127442f7a2d9b`

## Finding

Production heartbeat construction passes a shared query catalogue into `createMeteredD1Database()`. The explicit `prepareAdmitted(queryId,...values)` and `batchAdmitted(specifications)` surfaces validate IDs and all bindings before provider prepare.

However, the wrapper's ordinary `prepare(sql)` still immediately calls the underlying D1 provider's `prepare(sql)` without catalogue admission. The heartbeat repository retains generic `all(sql,...values)`, `run(sql,...values)` and `firstBounded(sql,...values)` helpers that use this surface. A catalogue can therefore be present while those generic paths bypass it.

Current remaining production query shapes include three fresh/recovery due-job selector variants, the configuration-dependent usage-reservation insert, and dynamic batched heartbeat-event insert/readback shapes. Other direct helper call sites must be checked against the shared catalogue.

## Planned correction

1. Extend the catalogue with exact-SQL admission that checks the full binding array against one registered validator before provider prepare.
2. When a shared catalogue is supplied, make ordinary `prepare(sql)` defer provider prepare until `.bind(...values)`, `.all()`, `.run()` or `.first()` can be validated. Unknown SQL and mismatched bindings must fail before the provider call.
3. Preserve the current unrestricted wrapper behaviour only for isolated unit-test adapters created without a catalogue; production always supplies the shared catalogue.
4. Register every remaining production SQL shape with fixed SQL and strict binding validation, or convert it to an already-admitted fixed query. Dynamic SQL must be reduced to a finite set of known shapes.
5. Ensure ordinary `batch()` cannot accept unadmitted statements when a shared catalogue is active; `batchAdmitted()` must continue validating every member before preparing any provider statement.
6. Add provider-boundary tests proving unknown SQL and malformed bindings cause zero provider prepare calls, valid admitted SQL prepares exactly once, and mixed unadmitted batches never reach provider batch.

## Safety and acceptance

This is the final enforcement layer, not a replacement for per-query IDs, row ceilings, SQL/index review or binding validators. Do not claim universal admission until all production SQL shapes pass through it and exact-head Source CI proves compatibility.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
