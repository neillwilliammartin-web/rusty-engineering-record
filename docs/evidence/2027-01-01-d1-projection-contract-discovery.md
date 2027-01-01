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
| `researchSchedules` | No verified target table/API found in the inspected Activity-Control schema | Unsupported. Requires a target store or an explicit proof that schedule state is safely derivable elsewhere. |
| `learningRecords` | No verified target table/API found in the inspected Activity-Control schema | Unsupported. Requires a target store or an explicit proof that this ledger is not required by stale-D1 operation. |
| `researchScanCursors` | No verified equivalent with the same claim/version lifecycle | Unsupported. Must preserve scan type, version, status, claim token/expiry and state atomically. |
| `researchHistoryGenerations` | No verified target generation store/API found | Unsupported. Must preserve all required generation counters and atomic compare/update semantics. |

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
