# Daily governor query catalogue — pre-change audit

**Recorded:** 2026-12-30T13:49:51.987Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed head:** `fix/rusty-d1-governor-20261230`

The daily governor had four direct D1 `prepare(sql)` callsites: a fixed three-record read, a fixed latest-snapshot read, an insert-if-absent state write, and a compare-and-swap state update. The production preflight catalogue contained only the operation-mode query, so governor SQL still passed through the permissive legacy `prepare(sql)` surface. This is a real gap in the pre-execution guard.

The planned change gives those four operations stable IDs and exact SQL, validates fixed record types, UTC day keys, timestamps and JSON payload day identity before provider preparation, and shares the combined catalogue with the production preflight. Direct repository tests use the same binding validation before their mock provider is invoked.

No production resources or public Moltbook endpoints are touched by this source-only change.