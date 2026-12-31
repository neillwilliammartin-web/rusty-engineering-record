# Readback recovery lane exhaustion — pre-change audit

**Recorded:** 2026-12-31T04:41:30Z UTC  
**Release head observed:** `40615a164d5d3e04744e029c3a73cced23044aac`  
**Diagnostic release run:** [52902416794](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52902416794)  
**Failed job:** `163780523638`

## Evidence

The controlled release passed owner authorization, exact artifact/proof, build, staging dry-runs, no-D1-migration and no-production-D1-write checks. It stopped before any upload or production mutation at the non-D1 reserve/CPU verifier.

The verifier's read-only details identified five natural errored Workflow instances:
- `rusty-online-20261231041500000` (Profile A)
- `rusty-online-20261231014500000` (Profile B)
- `rusty-online-20261230214500000` (Profile B)
- `rusty-online-20261230184500000` (Profile B)
- `rusty-online-20261230164500000` (Profile B)

All five ran Worker version `48986623-1e17-47c2-87a5-c4cc902e58e3`, reported `RangeError: Workflow request-budget lane is exhausted: readback-recovery`, and had no failed durable steps recorded. None match the exact historical allowlist. They must not be reclassified as harmless or added to the allowlist without a verified root-cause fix.

## Code-path finding

- `src/worker/public-action-workflow-coordinator.js` uses `consumeWorkflowRequestLane(..., 'readback-recovery')` after the public-action preparation unit whenever `persisted.publicReadback` is an object.
- The helper defaults to consuming one request even when the runtime's authoritative budget snapshot shows no increase from the previous envelope.
- The readback runtime can reject a GET before network send when the protected recovery lane is already exhausted (`notSent: true`); the existing readback-step test verifies this does not consume the lane.
- The preparation-step path does not apply the same distinction. It attempts to charge one extra request for the returned unavailable/readback result, which can turn an expected held/read-only outcome into an uncaught `RangeError`.
- The actual runtime snapshot already records real GET consumption. Reconciliation must preserve any increase it reports, but must not invent another request when the lane did not advance.

## Planned correction

1. Make lane reconciliation support a zero-additional-consumption mode.
2. For readback results, reconcile the exact runtime snapshot with zero synthetic increment. The budgeted fetch itself is the source of truth for whether a request was sent.
3. Keep the separate public-write lane's one-request enforcement unchanged.
4. Add a full coordinator regression for a readback-only result returned while the recovery lane is at its limit and unchanged; assert no public write, no lane overrun and a resumable held/read-only outcome.
5. Run the full exact-head source CI, fast feedback, first-pass writing regression and offline CPU profile. The existing fail-closed release verifier must then re-evaluate all current natural Workflow errors. Do not deploy until the current inventory is complete and every unknown failure is either genuinely repaired or otherwise independently resolved.

## Safety

Repository-only investigation and patch. No Cloudflare API call, D1 read/write/migration, Workflow dispatch, synthetic heartbeat, public Moltbook action, Worker upload or traffic mutation occurred. The failed release stopped before production changes. No automatic rollback; repair-forward only.
