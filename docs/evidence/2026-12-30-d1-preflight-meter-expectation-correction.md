# D1 preflight metering expectation correction

**Recorded:** 2026-12-30T04:06:00Z  
**Source:** Rusty consolidated governor candidate, PR #1611.

## Finding

Exact-head source CI failed one assertion in `tests/worker/index.test.js`. The preflight correctly wrote two durable D1 records: the current UTC day's reservation and the next UTC day's carryover reservation. The test still expected a single row write from before cross-midnight carryover was added.

## Correction

Updated the regression to assert two measured row writes and two measured row reads (the operation-mode lookup and account snapshot lookup). The test now documents why both reservation records are required. No production D1 or Worker resource was touched by this correction.

## Validation

The change is submitted to PR #1611 and must pass the complete source CI, first-pass writing regression, fast PR feedback and offline CPU profile on the exact new commit before promotion.
