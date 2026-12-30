# D1 governor implementation gate review — 2026-12-30

**Recorded:** 2026-12-30T01:26:00Z  
**Scope:** Offline review of the account-wide governor prototype from closed draft PR #1612 against the account inventory, current Worker/Workflow entry points, and the Phase 2 design.  
**Production changes:** None. No D1 SQL, schema changes, Worker setting changes, deployment, synthetic heartbeat, Workflow trigger, or Moltbook action was performed.

## Decision

The prototype is useful as a calculation/ledger sketch, but it is **not safe to merge or deploy as a production governor**. Keep the single consolidated candidate PR #1611 open as a draft. Do not transplant the prototype wholesale until the blockers below are resolved and covered by offline tests.

## Confirmed gaps

### 1. Reservation is not enforcement

The prototype calculates and records a per-heartbeat reservation, but it does not connect that reservation to the live scheduled-handler or durable Workflow execution path. The existing Worker meter records rows after each D1 statement. The prototype's settlement compares actual usage with the reservation only after the work has completed.

That means an unusually expensive statement or heartbeat can exceed its reservation before the governor detects the overrun. Marking the day overdrawn after the work does not prevent the work from consuming the 25% account headroom. A 75% working ceiling is therefore not a proven hard safety boundary.

**Required:** demonstrate a pre-execution bound for each D1 operation or prove a conservative maximum per heartbeat from the actual SQL/query plans and enforce it before work. Post-hoc settlement alone is insufficient.

### 2. Insights has no documented completeness watermark

The database-level Insights endpoint is the billing-aligned account usage source. Query-level Insights are sampled diagnostic estimates and must not be mixed into the daily account balance. The account audit records the distinction and the 29 December database-level total above the published Free read allowance.

The reporting delay is described as a few minutes, but Cloudflare does not publish a guaranteed maximum delay. A 25-minute freshness check only proves that a response was recently retrieved; it does not prove that the response includes every recent batch.

**Required:** explicitly bound the maximum unreported tail using provider evidence or a separate conservative maximum-work bound. Do not describe the 25% reserve as mathematically sufficient until that proof exists.

### 3. Cross-midnight settlement is not atomic

The prototype updates the current-day ledger and next-day carryover in two separate compare-and-swap writes. If the current-day update succeeds and the next-day update conflicts, a retry sees the current-day reservation already settled and returns early. It can therefore leave the next-day carryover pending indefinitely.

This failure is conservative (it can hold next-day capacity) but it breaks idempotent recovery and can create a permanent avoidable hold.

**Required:** use an atomic D1 batch/transaction where supported, or make carryover reconciliation independently idempotent so a retry always completes both sides.

### 4. Reconciliation job and credentials are not yet validated

The proposed 15-minute GitHub Actions poller needs an account-wide D1 Insights read credential and a D1 query credential. The required GitHub secret names and permissions have not been verified. The poller also writes one aggregate snapshot to Rusty's existing production database; it is not a read-only job end-to-end.

**Required:** verify secret names/permissions without exposing values, verify the provider response schema and result-window semantics with a controlled read-only test, and account for the poller's D1 reads/writes in the same working ceiling before enabling its schedule.

### 5. Inventory and account-wide accounting must stay distinct

The account inventory identifies 10 databases and 30 Worker scripts. The live Worker meter only observes the Rusty production database. Account-wide Insights must continue to include every database and all activity, including non-Rusty workloads. Do not query or modify Barry Onions or AI Commercial Factory databases directly.

**Required:** retain the complete inventory assertion and account-wide aggregation tests. Treat an absent database in a usage window as zero reported activity for that window, not as proof that it can never consume resources.

## Integration acceptance tests still required

- Reservation occurs before any normal heartbeat D1 work, and both profiles use the same atomic account-wide ledger.
- A/B concurrent reservation attempts cannot over-allocate a shared remaining balance.
- Every D1 statement is bounded before execution or backed by a tested maximum-cost classification; post-hoc overrun detection is not accepted as prevention.
- Durable Workflow replay neither duplicates reservations nor double-counts usage.
- Unknown D1 metadata, missing snapshots, stale snapshots, regressed snapshots, failed reconciliation and partial settlement all fail closed without retrying public Moltbook actions.
- Settlement is idempotent across Workflow retries and process interruption.
- The :45 UTC slot crossing midnight is accounted against both days and its carryover is always recoverable.
- Governor and poller D1 overhead is included in the budget and verified against actual D1 statement metadata.
- No extra Cloudflare API request is added to a natural heartbeat.
- No new D1 database or production schema migration is introduced unless a separate schema review proves one necessary.
- Offline tests, full source CI, writing regression, offline CPU profile, and guarded release verification all pass before deployment.

## Current status

- The account inventory and evidence remain in consolidated draft PR #1611.
- The prototype in PR #1612 was closed unmerged to avoid a second competing candidate.
- Production Worker and D1 schema remain unchanged.
- The D1 governor is still outstanding and must not be described as deployed or complete.

## Audit update — 2026-12-30T01:27:13Z

- **Observation:** full source CI on exact candidate commit `ab100a30f99cf3d6e6b0a9b7b5d054e7db902bd0` completed with 2,625 passing tests and one failing test.
- **Failure:** `tests/unit/d1-free-reserve.test.js` intended to prove that an absent required Rusty database is rejected, but its fixture reduced the reported account database count along with the returned rows. The evaluator correctly stopped earlier at the incomplete-inventory guard, so the test did not reach the intended required-ID guard.
- **Decision:** correct only the test fixture by preserving the complete six-row account inventory and replacing the omitted Rusty database with a different database ID. Do not weaken or reorder production validation.
- **Safety:** no production calls, D1 writes, schema changes, Worker changes, Workflow triggers, synthetic heartbeats, or Moltbook actions.

## 2026-12-30T01:29:00Z UTC — observed single-slot spike bound

A narrow database-level Insights follow-up split 2026-12-29 into 30-minute windows. Four consecutive windows (01:30–03:30 UTC) each recorded 1.52–1.61 million rows read. Each one exceeded the entire 1.25-million-row protected headroom. Therefore the concern in blocker 1 is not theoretical: a single natural heartbeat window previously consumed more than the full safety buffer.

The first two substantive post-release windows on 2026-12-30 recorded 43,319 and 51,347 rows read respectively (the latter was still in progress at the observation time), and the old broad recovery query was absent from the current top-query sample. This supports the deployed query fix but is not yet a tested maximum-cost bound. Do not use the recent lower values as a hard cap without proving the current SQL paths cannot regress or scan substantially more data.

**Updated decision:** the governor needs a pre-execution bound on the current SQL/work-unit paths, or a safe way to split/defer work before a single heartbeat can cross its reservation. A daily ledger that only detects the overrun after a workflow finishes is not sufficient.


The four windows total 6,211,187 rows read, approximately 97.2% of the 6,389,923 full-day total. The sampled query-insights result restricted to 01:30–03:30 UTC shows the old broad `action_owners` CTE ran 32 times with an estimated 12,018,040 rows read. The sampled query figure is not billable usage, but it aligns in time and query fingerprint with the database-level spike. The deployed source now uses the bounded owner-first recovery query, and that old fingerprint is absent from the post-release sample.
