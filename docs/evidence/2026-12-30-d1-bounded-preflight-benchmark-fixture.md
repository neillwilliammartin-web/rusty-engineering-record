# Offline D1 preflight benchmark fixture correction

**Recorded:** 2026-12-30T13:26:01.364Z UTC  
**PR:** #1611  
**Reviewed failing run:** `52759330920`  
**Corrected benchmark commit:** `54106873f7b6c64eb75f3511cbc18746358f95bb`

## Finding

After the scheduled-launcher unit assertion was corrected, the offline CPU-profile workflow passed all 80 scheduled-launcher tests but then failed its benchmark phase-count check. The benchmark fake D1 still accepted only the former operation-mode SQL without `LIMIT 1`. The production preflight correctly emitted the bounded SQL, so the fake did not increment its read count; the final benchmark guard then reported that expected phase counts had not been exercised.

This is a stale offline fixture, not evidence of a production performance regression or live D1 failure.

## Correction

Updated `scripts/benchmark-scheduled-launcher.mjs` to accept the exact operation-mode SQL with `LIMIT 1`. No production source code was changed. The benchmark remains offline, uses deterministic fake D1 and Workflow bindings, and does not touch production resources.

## Validation

- The prior run's 80/80 scheduled-launcher tests passed.
- The benchmark itself failed because its fixture did not match the new bounded SQL.
- A fresh exact-head offline CPU-profile run is required after this correction. Do not claim a benchmark pass until the new run succeeds.
- PR #1611 remains draft, open, unmerged and undeployed. No live Cloudflare/D1 operation, Worker deployment, synthetic heartbeat, or public Moltbook action occurred.
