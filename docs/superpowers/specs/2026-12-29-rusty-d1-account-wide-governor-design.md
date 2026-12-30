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
- The 2026-12-30 00:00–01:30 UTC database-level Insights snapshot reported 94,667 rows read, 1,161 written and 1,011 queries, all attributed to rusty-balls-v1-live; no other database appeared in the full 10-database result. The 01:00–01:30 window alone reported 51,347 reads, 583 writes and 521 queries, with no additional D1 activity after the 01:15 heartbeat completed.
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

1. Before creating a durable Workflow instance, the existing scheduled-handler preflight atomically reserves a conservative maximum heartbeat allowance using the natural heartbeat ID and UTC day. No Workflow starts without a confirmed reservation.
2. The provisional maximum reservation is 2,000,000 rows read and 20,000 rows written. Two such reservations cannot be admitted concurrently against the 3,750,000 / 75,000 working ceilings, so overlapping A/B or duplicate starts cannot double-spend the same remaining allowance.
3. Before each durable Workflow step callback, a step-cost guard checks the account-wide estimate plus current heartbeat meter against the provider limit, preserving at least 500,000 reads and 10,000 writes below the Free hard limit. Initialization/recovery, ordinary work units, finalization/reporting and governor settlement have separate maximum-cost classes. Unknown step classes or unknown meter metadata fail closed before the callback.
4. Execute the existing unit through the Phase 1 meter. Persist the measured summary in the existing durable Workflow result envelope.
5. After each durable step returns, reconcile its measured usage against the heartbeat reservation. A failed ledger update retains the full reservation and blocks later steps; it must not throw after a public action has already succeeded.
6. Settle the reservation after finalization. Return unused reservation only when complete metadata proves the unused amount. On failure or incomplete metadata, retain a conservative unknown reservation.
7. On replay, use the stored envelope and reservation identity. Do not rerun the D1 callback or create a second reservation.

The governor now paces the remaining 3.75m-read / 75k-write working allowance across the remaining natural slots, with a maximum 200,000-read / 4,000-write reservation per heartbeat. The reservation includes preflight (200 reads / 5 writes), work and settlement (100 reads / 5 writes). Per-step bounds are 30,000 reads / 500 writes for initialization/recovery, 15,000 reads / 250 writes per ordinary work unit, and a 10,000-read / 150-write finalization reserve (9,900 / 145 for the finalization step). A single in-flight reservation is permitted. Before each new durable callback, the latest account-wide snapshot is read and its D1 usage is included in the durable step envelope. The step guard enforces both the per-slot reservation and the 3.75m / 75k daily working ceilings; the 500k-read / 10k-write provider guard remains an additional outer boundary. An unknown debit cannot be treated as a small average.

### C. Pace across 48 natural slots

The 48 natural :15/:45 UTC slots remain the scheduling cadence, not 48 separate quotas. At each preflight, calculate the account-wide estimate from billing-aligned Insights, Worker-local measured usage, pending reservations, other-database usage and governor overhead. Admit a heartbeat only when a full 2,000,000-read / 20,000-write maximum reservation fits inside the remaining working ceiling. This is intentionally conservative and prevents a worst-case heartbeat from being admitted on a small residual balance.

After settlement, replace the maximum reservation with actual measured usage plus fixed governor overhead. Normal post-release heartbeats have so far used about 43k–51k reads, so unused reservation should be released promptly and the natural slots can continue. A/B share the same ledger and account-wide ceiling; profile split is a pacing target only, not separate quotas.

## Account-wide reconciliation and governor implementation status

The account audit identified 10 D1 databases and their bindings across 30 Worker scripts. The production Worker-bound database is metered locally; account-wide database Insights remains the billing-aligned source for actual usage across every database. Databases with no usage in the window are omitted from Insights, which is acceptable because they contribute zero to the observed window. No other database is queried or modified by the poller.

The account-wide poller is implemented and merged to the repository's default branch in PR #1615. Its current schedule is being reduced from every 15 minutes to :00 and :30 UTC in PR #1617, 15 minutes before each natural :15/:45 heartbeat. This halves the overhead to 48 runs/day. Each run reads the exact UTC-day window from database-level D1 Insights and stores one snapshot in Rusty's existing production `rusty_runtime_records` table. It does not add a Cloudflare API call to a natural heartbeat. Its D1 operations are capped at 100 rows read and 5 rows written per run (at most 4,800 reads and 240 writes per day). The first scheduled production run and the D1 API token's write permission remain release gates.

Cloudflare describes Insights reporting as arriving a few minutes after a batch, but publishes no maximum delay. The unreported tail therefore remains a residual uncertainty. The candidate mitigates it by requiring a fresh snapshot (maximum age 25 minutes), rejecting regressions or incomplete windows, preserving a 1.25m-read / 25k-write daily working reserve, and retaining an additional 500k-read / 10k-write provider guard. These are substantial safety buffers, not a mathematical guarantee that an unbounded reporting delay can never exceed them. If the snapshot is stale, missing, regressed or malformed, Rusty holds before normal work.

The consolidated Phase 2 candidate is in PR #1611 and is not yet deployed:

- **Preflight reservation:** atomically reserve the equal share of remaining working budget across remaining natural slots, capped at 200k reads / 4k writes. The total includes preflight and settlement reserves. Only one different heartbeat may hold a pending reservation at a time, including a cross-midnight carryover.
- **Per-step execution guard:** before each new durable callback, read the latest account-wide snapshot row and meter that read in the step envelope. Enforce a 200k-read / 4k-write hard heartbeat ceiling, a 30k-read / 500-write initialization/recovery bound, a 15k-read / 250-write ordinary work-unit bound, and a 10k-read / 150-write finalization reserve (9.9k / 145 for finalization itself). The per-slot reservation and 3.75m / 75k daily working ceilings are both enforced. Replays reuse the stored envelope and do not repeat the guard or business callback. Unknown step names, stale/regressed snapshots or incomplete usage fail closed before a new callback.
- **Workflow metering:** each durable step's measured usage is stored in its Workflow envelope and aggregated before the next new step. The governor does not write a D1 ledger row after every step, avoiding extra D1 writes.
- **Settlement:** settle actual usage after finalization and in the caught-failure path. Replay is idempotent; cross-midnight :45 carryover is reconciled. If settlement cannot be confirmed, keep the reservation protected.
- **Daily stop:** deny new reservations when the account-wide estimate plus the new reservation exceeds the 3.75m / 75k working ceilings.

A Workflow that terminates abruptly before its catch/finalization path may leave a pending reservation. That blocks later work rather than releasing capacity on an assumption. This is a known fail-closed availability limitation; do not clear such a reservation without reliable evidence that the Workflow did not execute. Per-step D1 ledger writes or a separately verified recovery mechanism may be considered later, but must not be added if they materially increase D1 usage.

The 29 December account-wide Insights result above 5 million rows read and the earlier large recovery-query windows demonstrate why pre-execution enforcement is needed, not just post-hoc settlement. The deployed recovery-query change is encouraging. Current query-level Insights show low-thousands-of-rows execution for the principal recovery and discussion queries, but those are sampled diagnostics. The 200k per-heartbeat burst cap and per-step bounds remain subject to post-release natural-heartbeat measurements. Query-level Insights remains sampled diagnostic data; it is not the daily balance.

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

## Acceptance gates before production release

- The first scheduled account-wide poller run on `main` completes successfully and confirms the separate analytics-read and D1-write credentials.
- Exact release-head source CI, writing regression, offline CPU profile and fast PR feedback all pass.
- Offline tests cover account-wide aggregation, stale/regressed snapshots, missing metadata, concurrent reservations, duplicate IDs, step bounds, failure settlement and cross-midnight replay.
- The 200k / 4k heartbeat burst cap and 30k / 15k per-step bounds are reviewed against current SQL/query plans and the post-release recovery-query fix; do not infer safety from sampled query data alone.
- Confirm no new D1 database, schema migration, extra per-heartbeat Cloudflare API call or public Moltbook test action.
- Deploy only through the existing guarded release workflow, then validate natural heartbeats and green Moltbook Verified badges. Deployment success alone is not operational PASS.

## Decision

**The Phase 2 governor is implemented as a consolidated release candidate but is not yet deployed.** The poller prerequisite is merged to the default branch; its first scheduled production run is still to be verified. PR #1611 contains the preflight reservation, pre-execution guard, Workflow settlement, tests and production enablement flag. No production D1 schema migration is required. Keep the current Worker unchanged until the poller run and exact candidate checks pass. After deployment, operational PASS still requires natural heartbeat evidence and the green Moltbook Verified badge.

