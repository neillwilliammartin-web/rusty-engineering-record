# Rusty account-wide D1 daily governor — Phase 2 design checkpoint

**Recorded:** 2026-12-30T01:20:00Z UTC  
**Status:** design only; implementation blocked on safe reservation enforcement and reporting-tail protection  
**Scope:** separate follow-on PR. Do not fold into PR #1587.

## Goal

Pace Rusty's full Cloudflare Free D1 allowance across 48 natural heartbeat slots per UTC day without allowing Profile A and Profile B, overlapping durable steps, replays or interrupted work to reserve the same capacity twice.

Hard account limits remain 5,000,000 rows read and 100,000 rows written per UTC day. The user has confirmed that all Cloudflare account resources and allowances belong to Rusty. Do not subtract a hypothetical non-Rusty reserve. Actual usage from every database in the account still counts.

The existing release verifier has a separate operational working ceiling of 3,750,000 reads and 75,000 writes, protecting 1,250,000 reads and 25,000 writes inside Rusty's full account allocation. This is not a non-Rusty allocation: it is the established safety headroom policy. The 2026-12-27 release record documents a real working-ceiling breach at 3,765,789 reads / 8,347 writes. Preserve this policy in Phase 2 unless evidence and a separate owner decision change it; do not invent an additional reserve.

## Current evidence and boundary

- Phase 1 metering is implemented in PR #1587 and measures Worker-bound D1 statements, including reads/writes and unknown metadata. Durable Workflow step results carry versioned summaries; replay reuses the stored summary and aggregates once.
- A read-only account audit on 2026-12-30 inventoried all 10 account D1 databases and all 30 Worker scripts. The complete binding/schedule inventory is recorded in [2026-12-30 D1 account-wide inventory and query review](../evidence/2026-12-30-d1-account-wide-inventory-and-query-review.md). The account has no Pages projects.
- The live runtime meter sees only rusty-balls-v1-live (7d3e71bd-77c5-4840-9e72-f38686a900b6). Other Rusty bindings exist on non-scheduled isolated/candidate/retired Workers. Barry Onions has a scheduled D1-bound workload Worker; AI Commercial Factory has D1-bound Workers. They were only inventoried, not modified or queried. Their actual usage must be included in account-wide reconciliation.
- The 2026-12-30 00:00–01:20 UTC database-level Insights snapshot reported 94,667 rows read, 1,161 written and 1,011 queries, all attributed to rusty-balls-v1-live; no other database appeared in the full 10-database result.
- The 2026-12-29 full-day database-level Insights result reported 6,389,923 rows read, 1,917 written and 1,959 queries, above the published Free daily read allowance and consistent with the recorded D1 daily-read-exhaustion incident.
- Cloudflare documents database-level Insights as using the same data as D1 billing, while query-level Insights are estimates from sampled per-statement data. The 12,018,040 rows-read figure for the old recovery query is a sampled query-performance estimate, not an alternative account-wide billing total. Do not add query-level estimates to database-level totals.
- The older 12-million-estimated-row action-owner recovery query is absent from the 30 December top-query sample after the deployed owner-first/bounded query change. This is encouraging partial-day evidence, not a full-day performance proof.
- A 30-minute account-wide Insights breakdown for 29 December found four consecutive windows from 01:30–03:30 UTC with 1.52–1.61 million rows read each. Each single window exceeded the full 1.25m protected headroom. This confirms that a post-hoc daily settlement or 25% reserve alone cannot protect against an unbounded heartbeat/query spike.
- The first substantive post-release windows on 30 December were 43,319 reads (00:45–01:00) and 51,347 reads (01:15–01:20, still in progress). The deployed query change appears to have reduced the old spike, but two partial windows do not establish a maximum.
- Cloudflare's Free plan has 5,000,000 rows read and 100,000 rows written per UTC day; the user has confirmed that the account's "Standard" billing label means Free. Preserve the 3,750,000 / 75,000 working ceilings and the existing headroom policy.

## Required invariants

1. Every row read/write from every account database is either measured and attributed to the UTC day it consumed, or represented as a conservative unknown debit.
2. No two Profile A/B heartbeats or concurrent steps can reserve the same remaining allowance.
3. Reservation identity is idempotent across Workflow retries and replays: (utc_day, heartbeat_id, step_id, database_id, operation_class).
4. A replay reuses its durable usage envelope and never re-executes D1 or double-counts completed usage.
5. A failed step retains partial measured usage. Missing, malformed or incomplete metadata is unknown, never zero.
6. Interrupted pending reservations remain charged at their conservative maximum until exact completion or authoritative reconciliation.
7. At UTC rollover, old-day reservations are never silently moved into the new day. An unresolved cross-midnight operation must be charged conservatively to every day it may have consumed.
8. Governor bookkeeping itself consumes D1 rows read/written and must be included in the same budget.
9. No new per-heartbeat Cloudflare API request, extra telemetry request, synthetic heartbeat, manual Workflow trigger or public Moltbook action is introduced.
10. If account-wide usage cannot be reconciled, fail closed; do not claim a safe remaining budget.

## Candidate architecture

### A. One durable reservation ledger

Use one existing Rusty-controlled D1 database as the coordination ledger, subject to a later binding and ownership audit. Store daily counters and reservation rows with a unique idempotency key. Use a single D1 batch/transaction for reserve-or-read-existing so concurrent A/B calls cannot both claim the same budget.

A reservation contains UTC day and heartbeat/step identity; per-database read/write allowance; estimated maximum, actual measured usage and unknown state; pending / settled / unknown / reconciled state; creation/update timestamps and schema version.

The ledger must not become a second source of truth for public actions. It only governs D1 capacity.

### B. Reserve, execute, settle

1. Before a durable work unit performs D1 operations, atomically reserve a conservative upper bound for its read/write work.
2. Execute the existing unit through the Phase 1 meter.
3. Persist the measured summary in the existing durable Workflow result envelope.
4. Settle the reservation against the measured result. Return unused reservation only when complete metadata proves the unused amount.
5. If the step fails, loses its envelope or reports incomplete metadata, retain the conservative reservation and mark it unknown.
6. On replay, use the stored envelope and reservation identity. Do not rerun the D1 callback or create a second reservation.

Where exact upper bounds cannot be estimated, the step must either receive a pre-approved bounded maximum or be deferred. An unknown debit cannot be treated as a small average.

### C. Allocate across 48 natural slots

At each natural slot, calculate remaining_read = 5,000,000 - measured_read - reserved_read - unknown_read_debit; remaining_write = 100,000 - measured_write - reserved_write - unknown_write_debit; and remaining_slots = 48 - elapsed_or_reserved_slots.

The per-slot envelope is bounded by remaining allowance divided across remaining slots, but may be smaller where measured demand or known work indicates it. Never borrow future slots without recording the debt and recomputing the remaining schedule. Do not add an arbitrary emergency pool.

A/B reservations share the same ledger and account-wide ceiling. Profile split is a pacing target only, not separate quotas.

## Critical unresolved issue: account-wide reconciliation

The runtime only meters the production Worker-bound D1 database. The account audit now identifies all 10 D1 databases and their bindings across 30 Workers, but it does not provide an in-Worker authoritative counter for every possible D1 API caller. Pages projects are absent. The Barry scheduled Worker and AI Commercial Factory bindings are real account consumers; their activity must be counted in account-wide usage without modifying their workloads.

The database-level Insights endpoint currently returns all databases with reported activity (limit 1,000, greater than the 10 databases in the account) and omits databases with no usage in the window. Cloudflare describes its reporting delay as a few minutes after a batch, with no documented maximum. Database-level Insights is the correct billing-aligned account-wide usage source; query-level Insights is only sampled diagnostic data and must not be used as the daily balance. The remaining uncertainty is the unreported tail of recently completed batches, not a conflict between these two metrics.

Options to investigate before implementation:

1. **Meter every Rusty D1 access path that can be invoked in production.** The production Worker is metered. Test/retired bindings are not scheduled and must not be treated as active live consumers without evidence, but direct authenticated invocation cannot be excluded solely from Cron metadata.
2. **Use account-wide database Insights as reconciliation, not a per-heartbeat dependency.** Establish its exact billing semantics, reporting delay and safe staleness policy. Do not add a per-heartbeat Cloudflare API call. Any once-daily or existing-process reconciliation must be proven to fit the no-extra-resource/no-extra-heartbeat constraints.
3. **Keep a bounded safety headroom and fail closed when the starting balance is stale or ambiguous.** The 3.75m/75k working ceilings preserve 1.25m reads/25k writes within the account allowance. Do not treat an absent database result as proof that it will remain idle, and do not issue capacity from a partial or unreconciled snapshot.

The 29 December database-level result above 5 million and four 30-minute windows above 1.5 million confirm the need for pre-execution enforcement, not only post-hoc settlement. The deployed query fix is encouraging, but the current source still needs a conservative maximum-cost bound for each D1 operation/heartbeat. The remaining unresolved governor design issues are how to enforce that bound, protect against the unbounded reporting tail, and account for concurrent/failed Workflow steps and the governor's own D1 cost. No additional non-Rusty quota allocation is invented; actual activity from every database counts.

## UTC rollover and interrupted steps

- Reservation keys include the UTC day.
- A completed durable step is settled using its measured summary and original reservation.
- A pending step at rollover is not released. If its operation time could straddle midnight, conservatively debit its maximum against both day ledgers until reconciled.
- New-day capacity is not increased by old-day unused reservations unless authoritative usage proves the reservation never executed and the provider's daily accounting semantics permit release.
- If durable Workflow replay finds an unknown legacy result without a Phase 1 envelope, it creates a conservative unknown debit rather than zero usage.

## Cost and query budget

- Reuse existing heartbeat/Workflow boundaries and metering; do not write a ledger record per SQL statement.
- Keep the reservation operation bounded and idempotent; count its own reads/writes in the same meter.
- Benchmark exact ledger queries offline with concurrent Profile A/B reservation fixtures, duplicate identities, failed writes, interrupted steps and UTC rollover.
- Preserve the 50 SQL-query/invocation ceiling and below-11-ms Cron CPU requirement. If the ledger cannot fit without displacing protected public/community work or increasing unbounded reads, do not ship it.
- Do not use live D1 to benchmark or tune the governor.

## Acceptance gates before a separate implementation PR

- Complete source/config inventory of every account D1 database and every possible consumer, using only already-authorised GitHub evidence.
- Evidence-backed account-wide usage boundary for both database IDs; otherwise document fail-closed behavior as the only active mode.
- Offline tests for concurrent A/B reservations, duplicate heartbeat/step IDs, exact replay, partial failure, unknown metadata, database-level attribution, UTC rollover and cross-midnight interruption.
- Exact proof that ledger reads/writes are included in the account allowance and that no extra per-heartbeat Cloudflare request is introduced.
- Representative SQLite plan/VM benchmarks for dense and sparse reservations, plus the 48-slot day simulation.
- Full offline suite, strict CPU and release proof on exact source SHA.
- Separate PR and release approval. PR #1587 remains Phase 1/query-cost groundwork only.

## Decision

**Do not implement or deploy the Phase 2 governor yet.** Phase 1 metering and the bounded recovery-query change are deployed. The account inventory is now complete for the 10 D1 databases, 30 Worker scripts and Pages projects. Database-level Insights provides the billing-aligned total; query-level insights are sampled diagnostics only. The 29 December account total exceeded the Free daily read allowance. Continue offline reservation design and protection against the unbounded reporting tail. No production D1 schema or Worker change is authorised by this design checkpoint.
