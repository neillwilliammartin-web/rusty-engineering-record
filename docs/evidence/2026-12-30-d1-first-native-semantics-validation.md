# D1 native `.first()` semantics — implementation review and CI correction

**Recorded:** 2026-12-30T13:24:47.520Z UTC  
**PR:** #1611  
**Reviewed source head:** `46725ae9100d72f6e7c60f243e1bddb882ff7e88`  
**Test correction:** `49dfe63226c7551934c8c80ccc220b8160671873`

## Implemented behaviour reviewed

- The generic metered D1 statement wrapper now calls the provider's native `.first(columnName)` instead of substituting `.all()`.
- Native `.first()` results carry no D1 row counters. The meter records metadata as unknown for both success and provider failure, and rethrows the original provider error.
- The native-first regression test covers object return, optional-column return, null, no `.all()` call, unknown metadata, and unchanged error propagation.
- Internal repository call sites use a named `firstBounded` helper that calls metered `.all()` and takes the first row. Reviewed call classes are primary/unique-key reads, explicit `LIMIT 1` reads, one-row aggregate queries, and single-row `INSERT ... RETURNING` writes. The operation-mode preflight now explicitly includes `LIMIT 1` and uses `.all()`.
- Source scan found the only remaining direct `.first()` calls outside the generic wrapper in isolated/local test-only Worker entrypoints that use their own direct test D1 binding. No production repository caller was found in the scanned source tree.

## CI failure and correction

The offline CPU-profile workflow `52759078361` reached its isolated scheduled-launch test group and failed one assertion (79/80 passed). The failure was a stale test expectation in `tests/worker/workflow-scheduled-launcher.test.js`: it expected the old operation-mode SQL without `LIMIT 1`, while the implementation correctly emitted the new bounded SQL. The test's event label also said `d1-first` even though the fixture invokes `.all()`.

Updated the test to expect the exact SQL with `LIMIT 1` and renamed the event to `d1-all`. No production source change was made in this correction. Commit: `49dfe63226c7551934c8c80ccc220b8160671873`.

## Validation status

- The failure is diagnosed and the stale fixture assertion is corrected.
- A fresh exact-head CI run is required before calling this fix validated. The previous run's failure must not be represented as a pass.
- Native `.first()` intentionally leaves metadata unknown. Any generic call left on that path causes the governor to fail closed for the affected meter interval; internal production callers should remain on reviewed bounded queries.
- This does not solve the separate universal D1 SQL pre-execution admission blocker. The meter still observes completed D1 metadata after execution and is not a universal deny-before-call guard.
- PR #1611 remains draft, open, unmerged and undeployed. No production D1 call/migration, Worker deployment, synthetic heartbeat, public Moltbook write or challenge replay was performed.
