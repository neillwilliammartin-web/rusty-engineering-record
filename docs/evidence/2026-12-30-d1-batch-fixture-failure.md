# Offline CPU profile failure — D1 batch fake parity

**Recorded:** 2026-12-30T05:45:06Z  
**Run:** #52689008643, candidate code head `dfc023de8269a33f6b4d5dbc0e9e25fb25be0b00`  
**Scope:** Offline-only failure diagnosis. No live credentials or production resources were available to the run.

## Failure evidence

The full offline heartbeat/fake-D1 profile step ran 90 tests: 85 passed and 5 failed. Four stale-recovery tests failed while creating usage reservations; one completion-acknowledgement test failed for the same upstream reason. All failures surfaced:

`TypeError: D1 database batch() is unavailable`

Stack path:
- `src/persistence/d1-usage-meter.js:176`
- `reserveDailyUsageReservationSlot()` in `src/persistence/d1-heartbeat-repository.js`
- `reserveUsage()`

## Cause

The test's `createD1()` base fake correctly implements transactional `batch(statements)`. Six test-local wrapper objects around that base fake override `prepare()` to inject simulated failures but do not forward `batch()`. The metered D1 wrapper correctly refuses to emulate a production atomic batch when its underlying binding has no batch method. The production Cloudflare D1 binding supports batch.

## Planned fix

Forward `batch(statements)` from each wrapper to `baseDb.batch(statements)`. This retains the base fake's BEGIN/COMMIT/ROLLBACK behavior and still executes each wrapped statement's `run()`, preserving the tests' simulated failure injection. Do not add a non-atomic production fallback.

## Safety

This is an offline test-fixture correction only. No production Worker, D1, Cloudflare API, Moltbook state, or public activity was touched.


## Candidate fixture correction — 2026-12-30T05:45:27Z

- Added transactional `batch(statements)` forwarding to all six test-local wrappers around `createD1()`.
- Each wrapper delegates to the base fake's transaction implementation, which retains BEGIN/COMMIT/ROLLBACK and invokes the wrapped statement `run()` methods. The simulated crash hooks therefore remain active and rollback semantics remain testable.
- Commit: `57f37a2c84da3bd74435a1db733d89594f07fe63`.
- New exact-head CI has not yet appeared in the GitHub run listing. The failed profile is not claimed fixed until the full fake-D1 regression passes on the new head.
- No production change or live action.


## Follow-up failure from first fixture patch — 2026-12-30T05:46:18Z

The first patch inserted a batch forwarder at the top of each wrapper but also left a duplicate batch declaration after the prepare method in each of the six wrappers. Exact-head offline CPU run #52689178219 therefore reached the full test step and failed to parse `tests/persistence/d1-heartbeat-runtime.test.js` with `SyntaxError: Unexpected token 'async'`. The preceding 1,000+ tests in the profile job passed; the file-level parse failure prevented the runtime test file from running.

Corrective action: remove only the duplicate trailing declarations, retain the single leading batch forwarder in each wrapper, then rerun all exact-head checks. No production code change.


## Wrapper separator correction and duplicate-method cleanup — 2026-12-30T05:46:44Z

A branch comparison found a concurrent correction commit `85f5aa665e1ca874bd325f0e0a3b71345ff079ea` that added the missing commas between the wrapper `prepare()` and `batch()` methods. This fixed the syntax error. The earlier patch had also inserted a second, identical `batch()` method at the start of each wrapper while the original bottom-of-object forwarder was already present. The next cleanup removes only the redundant leading copies and retains the single bottom-of-object transactional forwarder in all six wrappers.


## Final fixture shape — 2026-12-30T05:47:01Z

- Removed the six redundant leading batch declarations.
- Each failure-injection wrapper now retains exactly one bottom-of-object `async batch(statements) { return baseDb.batch(statements); }` forwarder, after its `prepare()` method.
- The comma separator correction remains in place. The final diff only removes duplicate method declarations; it does not change the transaction implementation or failure hooks.
- Candidate commit: `8b3d4d3775a826b8df180ea2282a343c1e2702ff`.
- Exact-head CI is pending; no passing result is claimed yet.
