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

## Proposed enforcement model

1. **Account-wide snapshot:** keep the separate 15-minute GitHub Actions reconciliation job. It reads the billing-aligned D1 database Insights endpoint and stores one account snapshot in the existing Rusty production `rusty_runtime_records` table. It must not add a Cloudflare API call to a natural heartbeat. Reserve 100 D1 reads and 5 writes per poller run; at 96 runs/day this is at most 9,600 reads and 480 writes.
2. **Preflight reservation:** extend the existing operation-mode preflight to reserve capacity atomically before creating a Workflow instance. The reservation uses the natural heartbeat ID and UTC slot. It includes the preflight meter and governor bookkeeping reserve. If the account snapshot is missing, stale, regressed or malformed, or the reservation cannot be made, skip the heartbeat before normal D1 work.
3. **Conservative heartbeat reservation:** provisionally reserve up to 2,000,000 rows read and 20,000 rows written for one in-flight heartbeat. This is based on the historical 1.61m worst 30-minute window plus margin. It is a temporary reservation, not a charge: successful settlement releases unused capacity. This prevents two worst-case heartbeats from being admitted concurrently against the same remaining balance.
4. **Pre-execution step guard:** before each durable Workflow step callback, check the account-wide estimate plus current heartbeat meter against the provider limit, preserving at least 500,000 reads and 10,000 writes below the Free hard limit. Use a conservative maximum-cost class per step: the total heartbeat execution ceiling is 2,400,000 reads / 30,000 writes; initialization/recovery is bounded at 1,800,000 reads / 20,000 writes; ordinary work units at 250,000 reads / 5,000 writes; finalization/reporting at 99,900 reads / 4,995 writes; and governor settlement at 100 reads / 5 writes. Work steps must preserve the finalization reserve. Unknown step classes fail closed before the callback. These provisional bounds must be validated against the current SQL and query plans before the guard is enabled.
5. **Step settlement:** after a durable step returns, record its exact D1 usage in the existing Workflow envelope and update the heartbeat reservation idempotently. If the ledger update fails, retain the full reservation and block the next step. Do not throw after a public action has already succeeded.
6. **Workflow settlement:** settle actual usage after finalization; on failure, retain a conservative unknown reservation. Replay must not double-count. Cross-midnight :45 reservation/carryover must be recoverable even if one side of a two-record update succeeds and the other conflicts.
7. **Daily stop:** deny new heartbeat reservations when the account-wide estimate plus the maximum heartbeat reservation exceeds the 3.75m/75k working ceilings. This is a genuine resource hold; do not disguise it as a successful heartbeat.

## Why the 2.4m provisional step bound is not yet accepted

The historical largest half-hour window was 1.61m, and the old recovery query was subsequently changed. A 2.4m step bound gives margin over that observed incident and, together with the 1.25m account headroom, would leave 500k below the Free read cap if the bound holds. However, the first post-release day has only a small number of completed windows. The bound must be supported by current SQL/query-plan evidence and regression tests before production enforcement is enabled. It is not a guarantee against an unrelated or newly introduced unbounded query.

## Required tests before implementation can be marked ready

- No Workflow instance is created before a successful atomic reservation.
- A/B or duplicate scheduled invocations cannot reserve the same balance twice.
- Initialization/recovery, work-unit, finalization and failure-report step bounds are checked before callbacks.
- Unknown step names or unknown D1 metadata fail closed without repeating public actions.
- A completed step is not repeated when ledger recording is retried.
- A failed ledger write retains the reservation; later work cannot use it.
- Cross-midnight carryover remains correct after every partial-write/replay ordering.
- The poller and governor's own D1 reads/writes are included in the same budget.
- Tests cover a 1.61m historical spike, the 1.8m initialization / 250k work-unit / 2.4m heartbeat boundaries, and an over-bound step; the last case must stop later work and mark the day unsafe.
- No extra Cloudflare API request is added to a natural heartbeat, no new D1 database is created, and no production schema migration is introduced unless a separate review proves it necessary.

## Safety decision

This plan is not an approval to merge or deploy. The governor remains blocked until the pre-execution guard and all tests are implemented and pass. No production D1 SQL, schema, Worker, Workflow, secret, schedule or public Moltbook state is changed by this document.
