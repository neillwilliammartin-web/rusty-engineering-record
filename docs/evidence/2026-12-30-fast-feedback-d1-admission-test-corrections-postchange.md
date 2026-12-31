# Fast-feedback D1 admission test corrections — post-change evidence

**Recorded:** 2026-12-30T19:38:20.303Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact test-bearing head:** `a76e73c8d16d06f3237ddc666fbfebc185b5ff1c`

## Corrections made

- The unknown-SQL ordinary `.all()` assertion now uses `await assert.rejects()`, matching its asynchronous contract.
- The ordinary `batch()` rejection assertion now also uses `await assert.rejects()`.
- The public-action start binding test now uses `unsupportedBucket`; both documented supported buckets remain accepted by the production validator.

No production SQL, catalogue validator, public-action state transition, reservation logic or database behaviour was changed.

## Validation status

The correction is present in the exact test-bearing head above. Fresh Source CI and fast PR feedback must pass on the current head before these regressions are considered closed.
