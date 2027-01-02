# Community-action submission marker integration — 2 January 2027

**PR:** #1675 (draft, open, unmerged, undeployed)  
**Candidate branch:** `feat/d1-query-cost-observability-20261231`  
**Review checkpoint:** 2027-01-02 00:11 UTC  
**Purpose:** close the direct follow-agent/thread-participation POST bypass identified in the legacy sender audit.

## Code changes made; validation not yet proven

The D1-backed community executor now requires all four durable submission marker operations before it can reach the community POST adapter:

1. `savePublicActionPreparation`
2. `beginPublicActionSubmission`
3. `savePublicActionSubmissionReceipt`
4. `completePublicActionSubmissionReadback`

The executor now writes the prepared marker bound to the community reservation key and heartbeat ID before moving the job to running. It then requires the atomic begin result to be exactly `started` before calling `communityActions.submit()`. After transport, it stores a bounded receipt, persists the authoritative readback outcome, and closes the marker only for definitive visible/not-visible outcomes. Uncertain outcomes remain open for GET-only recovery. Failure to prepare/start fails closed with zero public writes.

The D1 repository preparation method now accepts a queued job as well as a running job. The later begin operation still requires the job to be running. This ordering lets the prepared marker exist before the job's running transition, which is needed to distinguish marker-backed execution from the old direct-send path.

The local fence fixture's legacy community start trigger now permits a running transition only when an `action_submission` marker already exists for that job. The one-way fence still blocks a prepared→started marker transition after activation. A fence test now checks both cases: old unmarked community start is blocked, while marker-backed job transition is allowed but its send-start marker update remains blocked.

Unit and application test doubles were updated to model the marker lifecycle; a unit regression checks that missing start authority produces zero POSTs. These tests have not yet been confirmed green on this candidate.

## Candidate commits

- `3e3f3660c0403e621d6733813e3a98e9b59b118b` — add durable marker lifecycle to community executor.
- `fe2e163461fab9670403aba1ac46611df57a085d` — permit queued preparation; begin remains running-only.
- `8cf0077081689929d066de731beb91720881cd9c` — adjust local fence fixture to distinguish marker-backed and legacy job starts.
- `cb29af5be777ab0b0fb3c2254f90cdf9dfd48bfd` — add unit-test marker store.
- `d5bb0267603878958fb723692006acdebda4bdc5` — assert marker lifecycle and fail-closed missing-start behavior.
- `d88db3ef4a5035c4808959f4fa6418474401348b` — add D1 fence regression for marker-backed job start vs blocked prepared→started.
- `fb61c492ecdecd97ad4ec5750e473c6ed0b8cba7` — add application test marker double.
- `4c146926cc64e1a338b262ffb0b692a10950223a` — correct heartbeat ID validation regex.

**Current exact PR head:** `4c146926cc64e1a338b262ffb0b692a10950223a`.

## Outstanding validation and follow-up

- No GitHub Actions workflow run or combined commit status was returned for the current exact head at this checkpoint. Do not claim these changes pass tests until exact-head Source CI and fast feedback return green.
- Check all existing community executor tests, including readback-only recovery, follow-agent no-op, uncertain outcomes, retries and reservation settlement.
- Add/confirm actual D1 repository test coverage for preparing a queued community job, then beginning only after it is running.
- Confirm the D1 fence test with the real fixture schema and trigger order.
- Confirm D1 query-cost bounds still cover the added preparation/start/receipt/readback operations; these reuse existing public-action marker query IDs.
- Audit every community sender entrypoint and deployed Workflow/old Worker version again after CI. Keep vote POST disabled or governed by the same marker.
- Production fence migration, already-started send drain/quarantine, immutable snapshot import acknowledgement, DO target integration and real runtime parity remain separate cutover blockers.

## Safety and release state

No production D1/KV/DO/AI/Workflow reads or writes, migration, fence activation, Worker deployment, heartbeat, Moltbook public action or paid resource was used. No Barry Onions resource was touched. PR #1675 remains draft/open/unmerged/undeployed. Job 9 remains **65% offline / 0% production** pending exact-head validation; overall production release remains **39% — BLOCKED**.


## 2027-01-02T00:21:00Z UTC — per-attempt retry identity and D1 start-query bound

- The community sender no longer reuses one terminal submission marker for a confirmed no-send retry. Each attempt now gets a distinct action-intent ID and idempotency key; job payload stores the current intent pointer and attempt number. Retry increments the attempt and preserves prior evidence.
- Readback-only recovery uses the saved current intent ID and supports legacy jobs that only have the original job ID.
- Added D1 runtime test coverage for no-send → new attempt → visible completion, asserting two distinct intent IDs/keys and both marker readbacks.
- Added `heartbeat-public-action-community-submission-start-write` to D1 cost policy at 4 rows read / 2 rows written. This query was previously unbounded/unapproved and caused the atomic start to fail before POST. The bound is provisional until exact-head test and metering proof.
- Previous candidate `b14e1be...` CPU profile: 154/155 passed; remaining failure was legacy readback-only intent lookup, now corrected in `47157fed...`. Fast feedback remained in progress on the previous SHA; Source CI was cancelled during branch advancement. Current candidate exact-head CI not yet returned.
- Job 9 remains 65% offline / 0% production. No production resource or public action used.


## 2027-01-02T00:23:00Z UTC — regression review and publication-status correction

- Previous candidate `b14e1be...`: fast feedback 3,282/3,297 passed, 15 failed; isolated CPU profile 154/155 passed. Source CI was cancelled during branch advancement.
- Identified causes: missing marker test doubles; older D1 fixtures lacking community reservation key binding; missing cost policy entry for `heartbeat-public-action-community-submission-start-write`; readback-only recovery failing to load legacy intent; badge gate incorrectly treating visible comments as uncertain.
- Current candidate fixes all identified causes. It uses unique per-attempt intent/marker IDs and idempotency keys, a 4-read/2-write community-start bound, readback-only legacy intent fallback, and publication PASS on authoritative visibility independent of badge status.
- Added a D1 runtime regression for confirmed no-send followed by a distinct new attempt.
- Current exact-head CI still pending; no completion percentage increase. Job 9 remains 65% offline / 0% production.
