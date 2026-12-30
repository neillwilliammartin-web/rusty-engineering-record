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


## Post-change evidence — 2026-12-30T05:29:52Z UTC

- Usage and community reservation reads now start from their existing status-filtered, created-time partial indexes and stop at 2,001 candidate rows.
- A 2,001st row is an overflow sentinel. The repository returns `status: overflow` with no partial reservations/actions and `safeToReleaseLease: false`.
- `recoverStaleRun()` now stops immediately on overflow; it does not reconcile a truncated set or proceed to lease release.
- Added offline regressions for 2,001 pending usage rows and 2,001 pending community rows. Both assert overflow and that the stale lease cannot be released.
- Repository commit: `2d9fee16e914a82c88ccfad6dffcd54a08ad823b`.
- Runtime commit: `fc7e0f2b74870a5ff91c9e0c57ff4c20d301d3bb`.
- Test commit: `01ca2df72cee2a838a3b20b1e659933a9b83be5b`.
- The CTEs use the existing migration-0008 partial indexes; no migration was added. Exact live EXPLAIN remains unverified and no live query was run.
- Validation is pending on the latest PR head. This fixes the stale-reservation candidate-set gap only; it does not complete universal per-query pre-execution enforcement, AI invocation ceilings, community daily aggregate bounds or the account completeness gate.
- No production resources or public Moltbook activity were changed.
