# D1 governor pre-execution enforcement plan

**Recorded:** 2026-12-30T01:34:00Z UTC  
**Status:** proposed offline implementation design; not yet coded, merged or deployed  
**Base:** deployed release source `b5e0248095ff46fc4933b48b5b759b023c206d50`

## Evidence used

- The 2026-12-29 database-level D1 Insights total was 6,389,923 rows read.
- Four consecutive 30-minute windows on 29 December each used 1.52–1.61 million rows read. The old broad `action_owners` recovery CTE appears in the sampled query diagnostics for that same period.
- The deployed source has replaced that broad recovery query with the bounded owner-first path. It is absent from the 30 December top-query sample.
- The first two substantive post-release windows used 43,319 and 51,347 rows read. The latter completed by the 01:30 UTC follow-up. These are observations, not a proven maximum.
- The 3,750,000 read / 75,000 write working ceilings leave 1,250,000 reads and 25,000 writes below the published Free limits.

## Implemented candidate enforcement model

1. **Account-wide snapshot:** the separate 15-minute GitHub Actions reconciliation workflow is merged to the default branch in PR #1615. It reads the billing-aligned D1 database Insights endpoint and stores one account snapshot in the existing Rusty production `rusty_runtime_records` table. It adds no Cloudflare API call to a natural heartbeat. Reserve 100 D1 reads and 5 writes per poller run; at 96 runs/day this is at most 9,600 reads and 480 writes. First scheduled production run is still to be verified.
2. **Preflight reservation:** implemented in `readOperationModePreflight`. It reserves capacity atomically before creating a Workflow instance, using the natural heartbeat ID and UTC slot. The reservation includes the preflight meter and governor bookkeeping reserve. If the account snapshot is missing, stale, regressed or malformed, the required Workflow binding is unavailable, or the reservation cannot be made, the heartbeat is held before normal D1 work.
3. **Conservative heartbeat reservation:** provisionally reserve up to 2,000,000 rows read and 20,000 rows written for one in-flight heartbeat. This is based on the historical 1.61m worst 30-minute window plus margin. It is a temporary reservation, not a charge: successful settlement releases unused capacity. This prevents two worst-case heartbeats from being admitted concurrently against the same remaining balance.
4. **Pre-execution step guard:** implemented through `createD1MeteredWorkflowStep` and `runResearchWorkflowInstance`. Before each new durable Workflow callback (not on replay), read the latest account-wide snapshot row from Rusty's D1 record table, meter that read inside the durable step envelope, and check the maximum of the refreshed account total and the preflight estimate plus current heartbeat usage. Enforce both the 3.75m / 75k daily working ceilings and the 500,000-read / 10,000-write provider guard. Use a conservative maximum-cost class per step: the total heartbeat execution ceiling is 2,400,000 reads / 30,000 writes; initialization/recovery is bounded at 1,800,000 reads / 20,000 writes; ordinary work units at 250,000 reads / 5,000 writes; finalization/reporting at 99,900 reads / 4,995 writes; and governor settlement at 100 reads / 5 writes. Work steps must preserve the finalization reserve. Unknown step classes fail closed before the callback. These provisional bounds must be validated against the current SQL and query plans before the guard is enabled.
5. **Step settlement:** each durable step's exact D1 usage is recorded in its Workflow envelope and aggregated in the in-memory heartbeat meter. The aggregate is checked before the next new step. A separate D1 ledger update after every step is deliberately not implemented because it would add extra D1 writes. If the Workflow crashes before final settlement, its reservation remains pending and blocks further work; this is fail-closed but is a remaining recovery/availability limitation.
6. **Workflow settlement:** implemented after normal finalization and in the caught-failure path. Settlement is idempotent, replay-safe, and preserves the cross-midnight :45 carryover even if one side of the two-record update succeeds and the other conflicts. If settlement cannot be confirmed, the reservation remains protected.
7. **Daily stop:** implemented. Deny new heartbeat reservations when the account-wide estimate plus the maximum heartbeat reservation exceeds the 3.75m/75k working ceilings. This is a genuine resource hold; do not disguise it as a successful heartbeat.

## Why the 2.4m provisional step bound is not yet accepted

The historical largest half-hour window was 1.61m, and the old recovery query was subsequently changed. A 2.4m step bound gives margin over that observed incident and, together with the 1.25m account headroom, would leave 500k below the Free read cap if the bound holds. However, the first post-release day has only a small number of completed windows. The bound must be supported by current SQL/query-plan evidence and regression tests before production enforcement is enabled. It is not a guarantee against an unrelated or newly introduced unbounded query.

## Hot-path query review

A read-only production query-plan review was completed at 2026-12-30 01:56 UTC. Public-comment history, the dynamic 72-hour discussion selection and pending usage-reservation recovery already use their intended indexes. Held-job recovery and pending public-action submission selection still begin from broad indexes, so two partial-index improvements are proposed separately in PR #1616. That PR is deliberately not part of this Worker release because the guarded release workflow rejects D1 migration files. No production schema change has been applied.

## Validation and remaining release gates

- No Workflow instance is created before a successful atomic reservation.
- A/B or duplicate scheduled invocations cannot reserve the same balance twice.
- Initialization/recovery, work-unit, finalization, failure-report and settlement bounds are checked before callbacks.
- Unknown step names or unknown D1 metadata fail closed without repeating public actions.
- A completed step is not repeated on Workflow replay.
- Cross-midnight carryover remains correct after partial-write/replay orderings.
- The poller and governor's own D1 reads/writes are included in the same budget.
- Offline tests cover the historical 1.61m spike, the 1.8m initialization / 250k work-unit / 2.4m heartbeat boundaries, an over-bound step, snapshot regression, reservation concurrency, missing snapshots, settlement and poller row budgets.
- No extra Cloudflare API request is added to a natural heartbeat, no new D1 database is created, and no production schema migration is introduced.
- The first scheduled poller run on `main` must succeed before the production Worker release.
- Final source CI, writing regression, offline CPU profile and fast PR feedback must all pass on the exact release head.

## Safety decision

The governor is implemented in the consolidated candidate PR #1611 but is not yet deployed. The production config enables it only when that candidate is released. The poller schedule is merged to `main` in PR #1615; its first scheduled run and token permissions still need verification. No production D1 migration or schema change is required. The existing Worker remains unchanged until the exact candidate checks pass and the poller snapshot is confirmed. A pending reservation after an abrupt Workflow crash remains a known fail-closed availability limitation; do not release it without reliable evidence that the Workflow did not execute.
