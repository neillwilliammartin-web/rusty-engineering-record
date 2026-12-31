# D1 stale-snapshot heartbeat continuity investigation

**Initial audit time:** 2026-12-31T10:04:52Z
**Latest audit update:** 2026-12-31T10:11:44Z
**Candidate branch:** `fix/d1-stale-snapshot-heartbeat-continuity`
**Base:** `rusty-production-release-20261211` at `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`
**Production changes:** None. No heartbeat, Workflow, D1 data, KV, or public Moltbook actions were invoked.

## Evidence reviewed

- `src/persistence/d1-daily-governor.js`: snapshot validation rejects snapshots when retrieval age or reporting-window age exceeds 35 minutes. The existing estimate uses a fixed 40-minute tail (five-minute Insights offset plus 35-minute maximum age), so it cannot safely cover an older snapshot gap.
- `src/worker/index.js`: `readOperationModePreflight` calls `reserveHeartbeat`; any `D1DailyGovernorError` becomes a `d1-budget-deferred` preflight skip.
- `src/worker/scheduled-handler.js`: a preflight skip returns immediately with zero steps and zero public writes. The required Workflow is not started.
- `src/worker/research-workflow-instance.js`: the Workflow requires a confirmed D1 reservation before runtime construction and rechecks account-wide usage before metered steps.
- `tests/persistence/d1-daily-governor.test.js` and `tests/worker/index.test.js`: existing coverage enforces freshness, account-wide accounting, reservations, and fail-closed behaviour.
- Existing production evidence established that the 09:40 UTC reconciliation workflow was delayed until 09:51:48 UTC, leaving the 08:53:40 UTC snapshot stale at the 09:45 UTC heartbeat.

## Accounting decision

Rusty is the only person with access, but the Cloudflare D1 allowance is account-wide, not per-person. The estimate must not add a fictitious allowance for other users. It must continue to include all measured D1 databases in this account, because all of them consume the same account-wide quota. No other-database counter may be silently set to zero.

## Historical and retired cost evidence — 2026-12-31T10:09:27Z

### Existing exact query-cost contract

- The existing contract covers 128 fixed query IDs plus 12 generated reservation-insert variants (140 catalogue entries).
- Each admitted query reserves explicit worst-case rows read and written before provider preparation. There is no generic fallback for an unknown query.
- Query bounds include index and trigger writes, not only logical table-row changes. Missing or exceeded provider metadata fails closed.
- The complete maximum heartbeat path is documented as 175,200 rows read and 18,440 rows written: preflight 200/12, initialization 150,000/7,000, one work unit 15,000/800, finalization 9,900/10,623 and settlement 100/5. The overall heartbeat cap remains 200,000/18,440.
- The current per-work-unit ceiling is 15,000 reads / 800 writes. The initialization, finalization and settlement ceilings remain separately bounded.
- These are conservative source-derived admission maxima, not observed average costs. They must not be reduced merely because a particular historical run used fewer rows.

### Historical production readings

- 2026-12-29 account-level D1 Insights reported 6,389,923 rows read and 1,917 rows written for the day.
- Four consecutive 30-minute windows on 2026-12-29 recorded 1,549,324; 1,610,648; 1,527,643; and 1,523,572 rows read. These were associated in time with the retired broad action-owner recovery query, whose sampled query-level estimate was 12,018,040 rows across 32 executions. The query-level estimate is sampled and is not the billing total.
- On 2026-12-30, after the query/index correction, the first substantive post-release readings were 43,319 rows read in 00:45–01:00 and 51,347 rows read in the in-progress 01:15–01:20 window. The 51,347-row five-minute window is the current read baseline; writes used 18,676 rows over 00:00–19:51.
- The 2026-12-30 23:38:44 account-wide snapshot reported 3,652,747 reads and 21,437 writes, with one database showing usage. The existing 30-minute conservative tail calculation doubled the larger of historical baseline and current-day rate, adding 616,164 reads and 942 writes. This was an estimate, not provider-certified completeness.
- No comparable retired-version D1 daily series was found in the reviewed evidence. Retired peak figures are retained as historical risk evidence, not fabricated into a current-version per-action average.

### Mandatory no-underestimation policy

1. Keep the exact per-query worst-case contract as the atomic source of truth. Unknown query IDs, missing bounds, missing row metadata, or observed usage above a declared bound remain hard failures before further work is admitted.
2. Build each planned job/action estimate by summing every query bound on its reachable execution path, multiplied by the maximum permitted repeat count. Include initialization, discovery, claim/checkpoint, work, retries, recovery, finalization, settlement and index/trigger effects. Do not use average observed cost as the reservation.
3. Where a complete path cannot be enumerated or its maximum repeat count is not proven, reserve the full existing work-unit/heartbeat ceiling or hold that work. Never infer a cheaper cost from incomplete history.
4. Use historical live readings to calibrate the account-wide unobserved tail and detect regressions. Use retired high-cost readings as stress/risk evidence only where the old query path is proven absent; do not let a retired average replace the current source-derived maximum.
5. Keep actual measured usage, estimated unobserved usage, pending/unknown reservations and planned future work separate in evidence. Admission uses the conservative combined total.
6. If evidence cannot bound account-wide usage during the stale interval, or the snapshot exceeds an explicitly tested maximum fallback age, hold D1-dependent work. Do not create an allowance by assuming other databases are idle.
7. Preserve the 25% Free-plan reserve and all current per-query, per-step, per-heartbeat, daily and public-action limits. A safe defer must retain resumable job/checkpoint state and must not mark unfinished work complete.


## Candidate implementation checkpoint — 2026-12-31T10:11:44Z

Candidate-only changes are committed; production remains unchanged.

- Source commit `81e18fd45ce84a3eb0d02680274b4e36a691c358`: adds a strict 95-minute stale-snapshot fallback ceiling (two 30-minute poller intervals plus the existing 35-minute freshness window). Normal 35-minute validation remains unchanged.
- The fallback recomputes the tail from the actual reporting-window end to the current decision time, retaining at least the existing 40-minute tail and the established maximum-of-baseline/current-day rate with the 2x multiplier. It recalculates from measured counters rather than stacking a second tail on the persisted estimate.
- Both preflight reservation and the Workflow's later account-snapshot refresh use the same bounded fallback. Missing, malformed, regressed, future-dated, inconsistent and over-age snapshots still fail closed.
- The reservation now requires the full 200,000-read / 18,440-write heartbeat burst. It no longer admits a partial reservation merely because a smaller minimum-work amount remains. Unused reservation is still released by normal settlement.
- Reservation evidence now carries snapshot mode, snapshot age, reporting-window age and estimated tail rows.
- Test commits `113c316d10e869c11a3ae662b1957bcc817fb806` and `a29f20a8bf038ba3f2b05993396067805f06713c` add coverage for full-gap estimation, the 95-minute boundary, refusal of partial reservations and the Workflow snapshot-refresh path.
- These tests have been added but have **not yet been run**. Exact-head CI is required before this candidate can be considered validated.
- Existing preflight behavior remains: if admission is unsafe, the scheduled handler returns without launching the D1-dependent Workflow and records zero work/public writes. A separately labelled status-only reporting enhancement remains to be reviewed; no research/public success may be claimed for a deferred heartbeat.

The full reservation is intentionally conservative. It can defer a heartbeat even where a smaller specific task might fit; this avoids starting a job without enough budget for its complete worst-case heartbeat path. A future path-specific planner may reduce that conservatism only when every reachable query and repeat count has a reviewed upper bound.

## Required design

1. Read the newest persisted snapshot without discarding it solely because it is older than the normal freshness window.
2. Reject missing, malformed, regressed, future-dated, or incomplete snapshots.
3. For a stale-but-valid snapshot, extend the conservative tail estimate across the entire interval from the reporting-window end to the current decision time, using the established observed/baseline rate method and its conservative multiplier. Bound maximum fallback age explicitly.
4. Admit D1 work only when the adjusted account-wide estimate, all pending/unknown reservations, and the complete new heartbeat reservation remain below the existing 75% working ceilings. Preserve the 25% reserve and every existing per-step/preflight/settlement limit.
5. If D1 admission is not safe, do not launch the D1-dependent research Workflow without a reservation. Investigate a truly D1-independent heartbeat-status path; it must not claim research or public activity succeeded.
6. Expose snapshot mode, age, estimated tail, and remaining safety margin in content-free status evidence.
7. Add deterministic tests for fresh, stale-within-bound, over-age, malformed, regressed, insufficient-headroom, and no-reservation status-only cases.

## Guardrails

- Do not weaken the stale/regression/integrity checks, CAS reservation model, in-flight protection, quota ceilings, or public-action limits.
- No synthetic/manual heartbeat, manual Workflow dispatch, production restart/pause, D1/KV writes, migrations, or public action replay.
- £0 budget; Cloudflare Free only; Gemma 4 26B remains unchanged.
- This audit records investigation and candidate-only implementation. Tests remain pending exact-head CI; no production deployment or runtime action is claimed.
