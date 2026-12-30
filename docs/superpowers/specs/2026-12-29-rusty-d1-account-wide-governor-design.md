# Rusty account-wide D1 daily governor — Phase 2 design checkpoint

**Recorded:** 2026-12-29T22:59:00Z UTC  
**Status:** design only; implementation blocked on account-wide usage reconciliation  
**Scope:** separate follow-on PR. Do not fold into PR #1587.

## Goal

Pace Rusty's full Cloudflare Free D1 allowance across 48 natural heartbeat slots per UTC day without allowing Profile A and Profile B, overlapping durable steps, replays or interrupted work to reserve the same capacity twice.

Hard account limits remain 5,000,000 rows read and 100,000 rows written per UTC day. The user has confirmed that all Cloudflare account resources and allowances belong to Rusty. Do not subtract a hypothetical non-Rusty reserve. Actual usage from every database in the account still counts.

The existing release verifier has a separate operational working ceiling of 3,750,000 reads and 75,000 writes, protecting 1,250,000 reads and 25,000 writes inside Rusty's full account allocation. This is not a non-Rusty allocation: it is the established safety headroom policy. The 2026-12-27 release record documents a real working-ceiling breach at 3,765,789 reads / 8,347 writes. Preserve this policy in Phase 2 unless evidence and a separate owner decision change it; do not invent an additional reserve.

## Current evidence and boundary

- Phase 1 metering is implemented in PR #1587 and measures Worker-bound D1 statements, including reads/writes and unknown metadata. Durable Workflow step results carry versioned summaries; replay reuses the stored summary and aggregates once.
- The runtime meter sees only the Worker-bound database rusty-balls-v1-live (7d3e71bd-77c5-4840-9e72-f38686a900b6).
- The account-wide verifier requires and counts a second database beef045c-1d5a-416d-b76b-0468a1065167.
- The repository-only source/config inventory is recorded in [2026-12-30-account-d1-source-consumer-inventory.md](../evidence/2026-12-30-account-d1-source-consumer-inventory.md). The second database appears only in wrangler.isolated-runtime.jsonc; its deployment workflow is permanently disabled. The active offline validation uses wrangler.isolated-test.jsonc, which has no D1/KV/AI/R2/DO/Cron binding. Live and staging configs bind only the primary database. This still does not prove no other account Worker/script, API token or direct API/console consumer can access either database; account-wide usage totals and a complete account inventory remain required.
- Historical account evidence from 2026-12-08 showed 2,611 account-wide rows read and 868 written, including 141 reads and 47 writes outside the Worker-bound database. This is partial-day historical evidence, not a current baseline or safe fixed reserve.
- No current account-wide usage was fetched because live Cloudflare calls are not authorised for engineering/diagnostics. Do not infer the second database is idle from repository configuration alone.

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

The repository already has `rusty_usage_reservations` (migration 0003) with `id` primary key, `bucket`, `chain_json`, `estimate`, `actual`, `job_id`, `day_utc`, `status` and indexes on `(day_utc,bucket,status)` and `(day_utc,status)`. This may support a D1 reservation ledger without a new table/migration, but do not repurpose it until offline tests prove deterministic idempotency, atomic concurrency control, and no collision with existing AI/community buckets.

Use one existing Rusty-controlled D1 database as the coordination ledger, subject to a later binding and ownership audit. Store daily counters and reservation rows with a unique deterministic idempotency key. Use a single D1 batch/transaction for reserve-or-read-existing so concurrent A/B calls cannot both claim the same budget.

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

The current runtime only meters one D1 binding. The second account database may have usage not visible to that meter. The governor cannot safely set its account-wide starting total from the Worker meter alone.

Options to investigate offline before implementation:

1. **Meter all Rusty D1 access paths.** Inventory every Worker, Workflow and account database consumer from already-authorised GitHub source/config evidence. If all database operations can be routed through instrumented Rusty runtime bindings, meter both databases and prove no bypass remains. This is only valid if the account inventory is complete and no unmetered consumers exist.
2. **Reuse an already-authorised account-wide usage source.** If an existing natural heartbeat or operational process already produces authoritative account-wide usage without an extra Cloudflare request, document its exact provenance, freshness, and failure semantics. Do not assume such a source exists.
3. **Fail-closed mode.** If neither option can establish a trustworthy account-wide total, the governor reports unknown and refuses to issue a new safe allowance. It must not treat the second database as zero or fabricate a reserve.

No option is selected yet. The 2026-12-08 historical audit is not enough to define a current non-Rusty allocation or fixed offset.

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

**Do not implement or deploy the Phase 2 governor yet.** Phase 1 metering and the due-job correctness fix are validated offline. The account-wide meter boundary remains incomplete because the second required D1 database is not measured by the runtime. Continue source/config inventory and offline design only; no Cloudflare calls or production changes.
