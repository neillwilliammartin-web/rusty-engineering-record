# D1 metering wrapper: `.first()` semantic and scan-cost regression

**Recorded:** 2026-12-30T13:12:05.175Z UTC  
**Reviewed candidate head:** `f55191d45f37e2fd7cf199d8a6d9a169d5691c57`  
**Source:** `src/persistence/d1-usage-meter.js`  
**Test:** `tests/persistence/d1-usage-meter.test.js`

## Finding

The metered statement wrapper implements its `first(columnName)` method by invoking the underlying statement's `all()`, then returning only the first result row (or requested column). The underlying provider's `first()` method is never called.

This is not equivalent in execution cost to D1's `first()`: `all()` may fetch/materialise every row matching the SQL. Any query whose SQL does not independently constrain the result to one row can therefore do much more work than its caller requested. The wrapper also returns the expected first-row shape, so ordinary functional tests can miss the additional scan/read cost.

The existing test named “metered D1 first preserves row and optional-column return shapes while collecting metadata” explicitly expects three `all()` calls and zero underlying `first()` calls. It validates return shape but codifies this potentially expensive substitution. This is a test gap, not proof that the substitution is safe.

## Safe correction options to evaluate

1. Preserve provider semantics by calling the underlying `statement.first(...)` and mark the usage result unknown, because this API does not expose D1 row metadata. Do not invent a row-read count. Assess the resulting governor/fail-closed impact before adopting.
2. Alternatively, replace affected repository `first()` call sites with explicit, reviewed SQL that is provably limited to one returned row, then use `all()` for metadata. This must preserve exact ordering, null/column behaviour and query semantics. Do not blindly append `LIMIT 1` to arbitrary SQL or alter queries with existing limits.
3. A future adapter-level safe bounded-query mechanism may be considered, but only with tests proving SQL semantics and candidate bounds.

## Required regression tests

- A fake provider must distinguish `first()` from `all()` and assert the metered wrapper calls the original `first()`, never `all()`, for a first-row request.
- Verify both row and optional-column return shapes and null results.
- Verify metadata absence is represented as unknown, never zero or a fabricated one-row count.
- Verify thrown provider errors are rethrown and marked unknown.
- Add a regression demonstrating that a query with many matching rows does not cause the wrapper to fetch all rows when the caller requested `first()`.

## Release impact

Treat this as a newly confirmed D1 safety/performance blocker. The current source CI result on code/test SHA `6cbeed60319a6761e1d28a5635615c2056a81afc` predates any correction and does not cover the required safe behaviour. Do not claim the D1 pre-execution gate is complete. PR #1611 stays draft and unmerged. No production D1 calls, migration, deployment, heartbeat, or public Moltbook action was performed for this audit.
