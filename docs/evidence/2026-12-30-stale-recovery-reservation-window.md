# Stale recovery reservation candidate windows

**Pre-change audit:** 2026-12-30T05:29:15Z UTC  
**Candidate:** PR #1611, current head `bc743e1886b7e30b55d556b4cf32fdce35243ec4`  
**Scope:** Offline source and fixture changes only. No live Cloudflare/D1 calls, schema changes, Worker deployment, Workflow trigger, synthetic heartbeat or Moltbook action.

## Evidence read before change

- `docs/evidence/2026-12-30-d1-governor-pre-execution-enforcement-plan.md`
- `docs/evidence/2026-12-30-d1-governor-implementation-gate-review.md`
- `docs/evidence/2026-12-30-d1-test-fixture-migration-parity.md`
- `src/persistence/d1-heartbeat-repository.js`, `inspectStaleRun()`
- `src/persistence/d1-heartbeat-runtime.js`, `recoverStaleRun()`
- `tests/persistence/d1-heartbeat-repository.test.js`

## Pre-change finding

The stale-run inspector selected every pending/unknown usage reservation and every pending/uncertain community reservation matching timestamp OR owner-state conditions. Neither query had a SQL candidate limit. The runtime then consumed these arrays to decide which work could be reconciled and whether the expired lease could be released.

## Planned safe correction

Build each query from a status-indexed candidate CTE with a 2,001-row window, include the candidate count as a sentinel, and only qualify owner/timestamp conditions after the candidate window. If the candidate count exceeds 2,000, return an explicit overflow inspection with no partial reservation/action data and `safeToReleaseLease: false`. The runtime must stop recovery immediately on that status. This is deliberately conservative: if the pending set is larger than the cap, recovery holds rather than silently ignoring the tail.

This bounds the number of candidate rows and owner lookups; the exact live query plan still requires separate proof and is not inferred from this offline source change.
