# D1 runtime test fixture migration alignment

**Recorded:** 2026-12-30T04:16:00Z

## Finding

After aligning the worker runtime-factory fixture, the full offline test and CPU profile exposed a second in-memory SQLite fixture: `tests/persistence/d1-heartbeat-runtime.test.js`. Its migration list stopped at 0009, while the repository's held-job recovery query now deliberately uses the partial index introduced by migration 0010. Production was independently read-checked and contains both 0010 indexes. This is a fixture omission, not evidence of a missing production index.

## Correction

Added migration 0010 to the D1 heartbeat runtime test fixture's migration sequence. The actual repository SQL and recovery behavior remain unchanged. No production database or Worker was modified.

## Validation

Re-run full source CI and offline CPU profiling on this exact commit. Do not promote until both pass.
