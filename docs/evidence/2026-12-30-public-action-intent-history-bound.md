# Public-action intent history candidate bound

**Audit:** 2026-12-30T05:27:50Z UTC  
**Candidate before change:** 19bf3b5afa246ed5ea372206448add86347d39d7  
**Scope:** Offline source and test change only. No live Cloudflare/D1 call, schema change, Worker deployment, synthetic heartbeat, Workflow trigger or Moltbook action.

## Pre-change evidence

The D1 governor implementation review and pre-execution enforcement plan require a finite bound on every query before it executes; a returned-row LIMIT alone is not accepted unless it bounds the candidate set. The current `savePublicActionIntent()` path reads every `action_intent` row for a parent job, ordered by attempt number, with no SQL limit. The input validator already restricts `attemptNumber` to integers 1–1000, but duplicate persisted rows can still make the result exceed that number. Therefore the validator alone is not a proof of the result count.

## Decision before change

Bound this specific parent-history read to 1,001 rows (the 1,000 permitted attempt-number ceiling plus one overflow sentinel). If the sentinel is present, stop before parsing history, writing a new intent, or making any public action decision. Do not truncate and continue. Add an offline regression that seeds 1,001 matching rows and proves the operation fails closed. This fixes one query shape only; it does not resolve the wider D1 pre-execution guard, stale-recovery reservation scans, community aggregates, AI invocation ceiling, or provider completeness gate.

## Expected safety effect

The SQL result and returned candidate set are bounded at 1,001 rows. The overflow path preserves all existing records and refuses a new intent; it does not delete, release, or rewrite any reservation or public-action history.


## Post-change evidence — 2026-12-30T05:27:50Z UTC

- Updated `savePublicActionIntent()` to request at most 1,001 parent intent rows and reject with `public-action-intent-history-overflow` when the extra sentinel is present.
- Added an offline regression that seeds 1,001 parent rows, calls the save path, expects the overflow rejection, and confirms the row count remains 1,001.
- Source commit: `1cb2c9e068419efd93b79663976f8f21f8a0ac5c`.
- Regression commit: `7a0e907c862e940bfbc8f7a2d91d0349cb7f6ce8`.
- Validation status at this audit point: source and test changes are committed; CI has not yet been checked.
- This is a bounded local fix only. PR #1611 remains draft and not deploy-ready; all other blockers remain open.
- No live Cloudflare/D1 call, production migration, Worker deployment, synthetic heartbeat, Workflow trigger or Moltbook action was performed.
