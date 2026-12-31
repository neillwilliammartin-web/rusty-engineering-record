# Operation-mode CAS duplicate regression cleanup — pre-change audit

**Recorded:** 2026-12-30T19:16:32.543Z UTC  
**PR:** #1611  
**Reviewed exact candidate head:** `5a926c776044c5549064d552d3c6df58b5c07895`

## Finding

The operation-mode CAS admission regression is present twice in `tests/persistence/d1-heartbeat-repository.test.js` under two names. The earlier test already covers invalid payload, timestamp and version bindings, verifies zero provider prepares, and confirms one valid prepare. A second test added later repeats the same cases and adds no distinct coverage.

## Planned correction

Remove only the duplicate second test. Preserve the earlier, more diagnostic test and the production catalogue entry/call sites unchanged. This reduces duplicate test maintenance without reducing coverage.

No production source or live data is changed.
