# 2027-01-01 — D1-to-Activity-Control projection contract discovery

Timestamp: 2027-01-01T19:43:00Z UTC  
Candidate: PR #1675, draft/open/unmerged/undeployed  
Scope: source/schema inspection only; no projection writes or live bindings.

## Finding

The eight-section D1 snapshot is complete as a bounded, fingerprinted source inventory, but it is not yet a projection-ready representation of the target Activity-Control database. The existing fixture importer intentionally stages raw rows and does not activate any target state. Inspection of `src/activity-control/state-machine.js`, `src/activity-control/index.js` and `src/activity-control/submission-protocol.js` identifies several target-schema mismatches and missing durable target stores.

## Source-to-target mapping inventory

| D1 snapshot source | Current target candidate | Projection status / missing proof |
|---|---|---|
| Runtime `job`, `notification`, heartbeat state/events/reports, notification cursors/pacing, operation mode, post draft/slot | `rusty_activity_notification_records` | Common envelope exists, but each record type needs explicit payload/state mapping, singleton identity rules, and readback parity tests. Raw JSON copy is not approved as an operational mapping. |
| Runtime `action_intent`, `action_submission`, `action_outcome` | Public-action state plus `rusty_activity_submissions` | Not mapped. Must preserve immutable owner identity, attempt lineage, prepared/started send boundary, receipt/readback evidence, terminal state and legacy visible-thread exception without creating a new send permit. |
| Runtime `ai_quota_lock` | `rusty_activity_ai_budget.quota_lock_json` | Candidate only. Validate day, reset boundary, lock reason and exact replay semantics before mapping. |
| `usageReservations` | `rusty_activity_ai_reservations` | Schema mismatch. D1 has job owner, chain, estimate/actual and reservation status; target requires purpose, provider/model attribution and settled usage source. No safe lossless mapping is established. Pending/unknown/released semantics also need explicit policy. |
| `communityActionReservations` | `rusty_activity_community_reservations` | Partial field match. D1 rows do not carry the target's separate `started` lifecycle; owner job linkage and each pending/uncertain/settled/released transition need parity and conflict rules. |
| `researchRecords` | `rusty_activity_notification_records` as `research_record` | Existing target record type and save/read methods exist, but exact source payload, timestamp and idempotent replay mapping still need tests. |
| `researchSchedules` | `rusty_activity_research_schedules` via `ResearchLedgerStore` | Storage/API now exists, including conflict-safe `seedSchedule`; this closes only the standalone schedule primitive, not snapshot projection. |
| `learningRecords` | `rusty_activity_learning_records` via `ResearchLedgerStore` | Storage/API now exists with immutable idempotent save and post-identity conflict checks. Exact source read-order and replay parity still require fixture verification. |
| `researchScanCursors` | `rusty_activity_research_scan_cursors` via `ResearchLedgerStore` | Version/lease compare-and-swap claim, checkpoint and completion APIs now exist. Projection still needs atomic exact-state seeding and restart/replay proof. |
| `researchHistoryGenerations` | `rusty_activity_research_history_generations` via `ResearchLedgerStore` | Seed and compare-and-swap advance APIs now exist. They do not yet reproduce D1's mutation-trigger semantics during research-record import. |

## Non-negotiable projection rules

1. Verify the full source snapshot and all source-to-source ownership constraints before opening a target transaction.
2. Build a deterministic projection plan with explicit mappings for every source section and record type. Unknown, unsupported or lossy mappings fail closed.
3. Preserve all source identities, ownership links, timestamps, statuses, attempts, cursor versions and generation counters. No implicit defaulting of missing values.
4. Imported actions are historical evidence only. Never create a prepared or started send permit from imported data. Started/uncertain actions remain quarantined for GET-only readback recovery.
5. Unresolved usage/community reservations remain non-claimable. Never convert unknown/pending state to settled or released.
6. Apply the entire target projection and a source fingerprint/manifest in one SQLite transaction. A duplicate exact fingerprint is idempotent; a different fingerprint for the same day is a conflict.
7. Crash before commit must leave no partial target state. Crash after commit must be recoverable by readback and exact replay.
8. Projection verification must compare every expected target row, section count and owner relation, and must prove no unexpected claimable actions or AI allowance were created.
9. Projection completion does not open production authority. The D1 sender fence, Workflow drain, single shared lease/cap/pacing/reservation/submission authority, D1-free stale runtime, measured AI proof and account-wide DO headroom remain separate gates.

## Next engineering slice

Do not start writing into the existing live-shaped Activity-Control tables yet. First add explicit target schema/API support for the four unsupported research state classes and define lossless mappings for AI usage reservations and public-action submission history. Then implement a pure deterministic projection planner and run it against isolated SQLite fixture storage with crash, restart, replay, conflict, row-tamper and zero-claimability assertions.

## Safety

This is repository source/schema inspection and documentation only. No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## Re-check after the research-ledger storage slice — 2027-01-01 19:55 UTC

The four standalone ledger primitives have since been added in `src/activity-control/research-ledger-store.js` and exposed through the offline `RustyActivityControl` facade:

- Schedule rows preserve `name` and canonical `next_at`; snapshot seed is insert-if-absent and rejects a different existing value.
- Learning rows preserve `id`, `post_id`, `observed_at`, `score` and the complete JSON payload; identical replay is idempotent and conflicting identity/content is rejected.
- Scan cursors preserve `cursor_id`, `scan_type`, `version`, `status`, claim token/expiry, state JSON and timestamps. Claims/checkpoints/completion use version and lease compare-and-swap.
- History generations have explicit seed/read/advance methods with monotonic compare-and-swap.

**Important remaining gap — research records and generation triggers.** The existing Activity-Control `saveResearchRecord` / `listResearchRecords` path still stores records inside `rusty_activity_notification_records` and calls `_assertNotificationStateDay()`. It is not a verified equivalent of D1's `rusty_research_records` schema and it is not available as an independent stale-D1 research ledger. The D1 migration `0012_research_scan_cursors_and_generations.sql` increments generation counters automatically on insert, update (including kind changes) and delete for four research kinds. The new target's manual generation-advance API does not reproduce those triggers.

A naive trigger on the target would also be insufficient for import: importing the current rows cannot reconstruct historical mutation counts, and trigger increments during bulk import could make the target generation differ from the source snapshot. The projection transaction therefore needs an explicit, atomic import mode that stages records without ordinary mutation increments, then restores and verifies the exact source generation values before commit. Normal post-import record mutations must increment old/new kinds exactly like D1.

Until that research-record store and import-mode contract exist, the four new ledger APIs are **storage groundwork only**. Do not mark the research section projection-complete or activate it.


## AI usage-reservation mapping — exact source/target mismatch

The source D1 table `rusty_usage_reservations` (migration `0003_persistent_heartbeat_runtime.sql`) stores:

- `id` (primary key)
- `bucket`
- `chain_json`
- `estimate` (positive REAL)
- `actual` (nullable REAL)
- `job_id` (required owner)
- `day_utc`
- `status` (`pending`, `unknown`, `settled`, `released`)
- `created_at`, `updated_at`
- `usage_source` (nullable `measured` or `estimated`)

The target `rusty_activity_ai_reservations` is a different ledger. It stores an integer Neuron estimate, AI purpose, reservation timestamp, settlement timestamp, status limited to `pending` / `settled`, and provider/model attribution. It has no source `job_id`, `chain_json`, or `unknown` / `released` lifecycle. A simple copy would either discard ownership and chain lineage or collapse unresolved/released states into a misleading AI state.

**Decision:** Do not map `rusty_usage_reservations` into `rusty_activity_ai_reservations` yet. Preserve the source rows as a distinct historical reservation ledger until a single shared reservation authority can atomically reconcile job ownership, workflow chain, Neuron estimate/actual, provider/model, unknown outcomes, release semantics and the daily invocation/Neuron caps. Do not create two independent active reservation authorities.

The target AI reservation adapter already requires exact provider `cloudflare-workers-ai` and a model ID, and verifies the durable receipt. That proves attribution shape for a new AI reservation; it does not prove that all existing source reservations have been reconciled or that provider usage is complete.

The safe next step is a deterministic cross-ledger mapping contract plus fixture reconciliation tests. It must account for every source row exactly once, keep unknown/pending reservations non-claimable, preserve released rows as historical evidence, and reject any record whose job owner or workflow chain is absent. No AI allowance grant follows from this work.


## Re-check after independent research-record import hardening — 2027-01-01 20:08 UTC

The dedicated ResearchRecordStore is now covered for insert, same-kind update, kind-change update and delete generation increments, exact generation restoration, replay/tamper detection and transaction rollback/restart.

Two additional fail-closed checks were added:
- Snapshot import rejects duplicate record IDs before opening the transaction. This prevents two source rows with the same identity from being silently collapsed by INSERT OR IGNORE.
- The crash/restart test reads the persisted import-mode flag and asserts it is inactive after rollback. The import-mode activation, record writes, generation restoration and deactivation are all inside one SQLite transaction; a failed transaction must leave the flag at its pre-import inactive value.

Commits: 0e9d2f51681658480fb64efaa8146574d3f3319f and b7ffa44fa9b9e13e1a25c9f57faa7102a7ba3885.

These checks are newly added and are not yet claimed as passing until exact-head offline CI completes. This remains an independent research storage primitive, not an eight-section D1 projection. No production authority is opened.
