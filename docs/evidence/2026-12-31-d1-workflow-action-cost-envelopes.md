# D1 workflow action-cost envelopes and full-reservation admission

**Recorded:** 2026-12-31T10:23:18Z UTC  
**Branch:** `fix/d1-work-unit-cost-envelope-20261231`  
**Base release commit:** `0321f9409484816a26a87e89d6c9eb95ece80007`  
**Reviewed candidate head at this checkpoint:** `47062450ae2a8a8d68f458b9793f635d7da97768`  
**Production:** unchanged. No Worker deployment, D1/KV write, migration, Workflow dispatch, manual/synthetic heartbeat or public Moltbook action.

## Evidence sources and what they mean

- `src/persistence/d1-query-cost-policy.js` contains 128 fixed query IDs plus 12 generated reservation-insert variants (140 catalogue entries). Each exact query has a reviewed worst-case rows-read/rows-written bound. Bounds are reserved before provider prepare; actual provider metadata is checked afterwards. Write bounds include indexes and triggers. Unknown IDs, missing metadata and bound violations fail closed.
- `docs/evidence/2026-12-31-d1-query-cost-contract.md` records the existing catalogue, SQL source windows, index proofs and phase budgets.
- `docs/evidence/2026-12-30-d1-heartbeat-query-cost-ledger.md` records bounded heartbeat/research source windows and account-level historical readings.
- `docs/RETIRED-WRANGLER-LIVE-OBSERVATION.md` documents a retired unsafe configuration, not a valid source of current per-action usage measurements. It must never be recreated or used as a current cost profile.

Historical readings are account-level calibration and regression evidence; they are not per-action prices. The old broad stale-owner query had a sampled query-level estimate of 12,018,040 rows across 32 executions, but that is not the provider's billed total and the old query path has since been replaced. It is retained as stress evidence, not copied into current per-action averages.

## Historical usage evidence

- 2026-12-29 account-level D1 Insights: 6,389,923 rows read and 1,917 written for the day.
- Four consecutive 30-minute windows on 2026-12-29: 1,549,324; 1,610,648; 1,527,643; and 1,523,572 rows read. These coincided with the retired broad action-owner recovery query.
- After the query/index correction, 2026-12-30 readings were 43,319 rows read in 00:45–01:00 and 51,347 in the in-progress 01:15–01:20 window. Writes were 18,676 through 19:51.
- The 2026-12-30 23:38:44 account-wide snapshot reported 3,652,747 reads and 21,437 writes. The conservative x2 reporting tail added 616,164 reads and 942 writes, projecting 4,268,911 reads and 22,379 writes. The read estimate was above the 3.75m working ceiling, so new D1 work remained blocked.
- No reliable retired-version per-action billing series was found. Do not invent one or substitute the retired aggregate sample for current source-derived query bounds.

## Source-derived path checks

The following are deliberately conservative sums of the exact query maxima. Some listed operations are conditional or mutually exclusive; summing them together adds headroom rather than reducing the reservation.

### Startup / post-slot reconciliation

- Recoverable held jobs: 8,000 reads.
- Today's post slots: 2,000 reads.
- Jobs by IDs: 90 reads.
- Up to 50 point-key intent reads: 50 reads.
- One additional date-scoped post-slot window: 2,000 reads.
- Conservative summed read path: 12,140, below the 25,000 startup ceiling.
- Five slot records, five associated jobs and one recovered held post's job/slot pair: at most 12 record writes × 11 = 132, below the 400 startup write ceiling.

### Public-action preparation — due-job selection

The test sums:
- Job-history overflow guard: 5,001 reads.
- Fresh due jobs: 30,006.
- Recovery due jobs: 30,006.
- Pending public submissions: 8,000.
- Submitted-post attempt count: 1,000.
- Shared comment/reply budget snapshot: 6,000.
- Community reservation insert: 5,000.
- Community reservation window: 51.
- Daily usage reservation window: 1,001.
- Public-action states by job IDs: 360.
- Jobs by IDs: 90.
- Public-action history: 4,000.
- Recent public comments: 4,000.
- Open-job recovery query: 30,006.
- Budget snapshots: 4,000.
- AI usage report: 4,000.
- Community shared-usage aggregate: 4,000.

The resulting deliberately broad read envelope is 136,521, below the 150,000 public-action-preparation ceiling, leaving 13,479 rows of headroom.

### Public-action preparation — stale-run recovery

- Stale running jobs: 2,001 reads.
- Stale usage reservations: 4,002.
- Stale community reservations: 4,002.
- Stale action-intent owners: 30,000.
- Jobs by IDs: 90.
- Community reconciliation readback: 2,000.
- Combined conservative read path: 42,095, below 150,000.
- Community reconciliation update: 6,000 writes.
- At most two stale actions per recovery pass add the bounded record/event/research/usage/community settlement writes in the regression calculation: combined 6,062, below the 7,400 public-action-preparation write ceiling.

The two public-action preparation paths are alternatives: stale-run recovery returns before ordinary due-job selection. They are each independently covered by the same phase envelope.

### Finalization

The research source cleanup is bounded at 2,000 reads / 10,000 writes. The 9,900-read / 10,623-write finalization step budget includes the other bounded finalization writes and preserves the separate 100-read / 5-write settlement tail.

## Revised phase budgets

| Workflow phase | Maximum rows read | Maximum rows written |
|---|---:|---:|
| Preflight | 200 | 12 |
| Initialization | 25,000 | 400 |
| Ordinary research / notification work unit | 15,000 | 800 |
| Public-action preparation | 150,000 | 7,400 |
| Finalization | 9,900 | 10,623 |
| Settlement | 100 | 5 |
| **Maximum documented sequence** | **185,200** | **18,440** |

The total stays within the existing 200,000-read / 18,440-write heartbeat cap. The 25% Cloudflare Free reserve and 75% daily working ceilings are unchanged. Ordinary research/notification work remains at its previous 15,000/800 limit; this change does not silently enlarge every step.

The step-name classifier now assigns the `public-write` preparation phase its own larger cost envelope. Initialization reserves enough for the largest future work phase plus finalization and settlement. Every step still checks cumulative actual usage and preserves the remaining finalization/settlement tail.

## Full-reservation rule

The governor previously allowed a heartbeat to start with any reservation above a small minimum-work threshold. That could start an intended job even when less than its complete worst-case heartbeat reservation remained.

The candidate now requires the full 200,000-read / 18,440-write heartbeat reservation before D1-dependent Workflow work starts. If either dimension cannot be reserved, preflight denies D1 work and the merged status-only path records the natural slot without starting the Workflow or performing public actions. It does not claim the intended work completed.

The full reservation is conservative and may defer work that might have fitted in a smaller measured run. That is intentional: do not reduce it to averages or partial reservations merely to increase apparent throughput. Normal settlement replaces the burst reservation with measured usage, releasing unused allowance.

## Separate resource dimensions

This change addresses D1 rows read/written only. Existing Workers AI daily invocation/usage reservations and protected external-subrequest lanes remain separate hard limits. This document does not claim that AI inference cost or external HTTP cost has been newly recalibrated from retired per-action readings. They must remain independently reserved and must never be treated as free because D1 headroom exists.

## Validation and release status

- Candidate tests cover the conservative path sums, startup write envelope, public-action phase classification, full-reservation refusal, phase budget arithmetic and finalization/settlement preservation.
- Tests have been added but have **not yet run**. Exact-head CI is required; no pass is claimed.
- PR #1673 is merged into the release branch and contains the 90-minute stale-snapshot fallback/status-only path. Its controlled release stopped at preflight because the required 09:45 Workflow instance was not found; no deployment was made. This candidate is based on the merged release branch and does not bypass that release gate.
- No production D1 query/write/migration, KV write, Worker deployment, Workflow dispatch, synthetic heartbeat, public challenge replay or Moltbook public action occurred.
- £0 budget, Cloudflare Free, Gemma 4 26B, cron `15,45 * * * *`, public action caps, 25% reserve and all secrets remain unchanged. Barry Onions is untouched.
