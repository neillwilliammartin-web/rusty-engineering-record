# D1 query catalogue — first production-path slice

**Recorded:** 2026-12-30T13:39:31.293Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Source commit:** `691726c044075427ae414ba3b723fd947203b544`  
**Scope:** source and regression-test changes only; no production access.

## Implemented

- Added `createD1QueryCatalogue(entries)` to `src/persistence/d1-usage-meter.js`. Entries require a unique stable ID, exact SQL text and a binding validator.
- Added `prepareAdmitted(queryId, ...values)`. It resolves the query ID and validates all bindings before calling the provider's `prepare()`; an unknown ID or invalid bindings fail before any provider call.
- Admitted statements are bound before they are wrapped and cannot subsequently be rebound through the wrapper.
- Migrated `readOperationModePreflight()` in `src/worker/index.js` to the catalogue entry `operation-mode-preflight`, with exact SQL and the two expected fixed binding values.
- Added regression tests for unknown IDs, invalid binding values, no provider calls on rejection, and prevention of post-admission rebinding.

## Exact source at checkpoint

- `src/persistence/d1-usage-meter.js`: `828e9c1893f708ea64843eae4eeb7a092717f33e`
- `src/worker/index.js`: `43b5d3d21b194413daae4c049db0412c0cceb05b`
- `tests/persistence/d1-usage-meter.test.js`: `f0339666244dd48349830d8efe45bca76a068143`

## Verification and remaining limits

- Source was re-read after the changes; the worker now calls `prepareAdmitted()` and the wrapper contains the admission implementation and rebinding guard.
- At checkpoint time, GitHub exposed no workflow runs or combined status for the new head `691726c044075427ae414ba3b723fd947203b544`. Therefore the new code and tests are **not yet CI-verified**. Do not describe the new slice as passing.
- This is only the first migrated query. The legacy `prepare(sql)` method remains available to unmigrated repositories; `.all()`, `.run()`, native `.first()` and `.batch()` are not yet universally default-denied. Universal pre-execution admission remains a hard release blocker.
- No production D1 query/write/migration, Cloudflare API call, Worker deployment, heartbeat or Moltbook public action was performed.
