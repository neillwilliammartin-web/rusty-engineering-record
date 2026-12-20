# Rusty migration 0009 — separate release and rollback review

Status: **APPLIED ON 20 DECEMBER 2026 — INDEPENDENT POST-APPLICATION READBACK PASSED — WORKER RELEASE REMAINS SEPARATE**

Candidate: `migrations/0009_error_classification_public_readback_fix.sql`
Candidate Git blob SHA-1 (exact committed file identity): `2fd54607d18432303b0560c77a30ec5664e9481b`.
The execution evidence must additionally record a freshly computed raw-file SHA-256 from the exact checked-out bytes; do not relabel the Git blob SHA-1 as SHA-256.
Current candidate PR: #921.
Production database: Rusty's existing Cloudflare D1 database only.
Budget/safety: £0; no new service, paid feature, test write, or use of Rusty's live activity allowance.

## 1. Purpose and exact scope

Migration 0009 is a forward-only data correction to the derived `rusty_error_classifications` table created by migration 0006. It does not create or alter tables, indexes, or columns. It does not modify the original `rusty_runtime_records.payload_json` heartbeat evidence.

It performs these corrections, using the corresponding original heartbeat event as the source of evidence:

1. Reclassifies qualifying profile transport/section failures from `configuration` to `public-readback`, while excluding the three explicit identity-mismatch reasons.
2. Aligns `worker-step-failed` records to `RST-RUN-001` or `RST-RUN-003` according to the recorded reason, with matching plain-English descriptions.
3. Aligns research-profile failures to `RST-RUN-004` / `runtime`.
4. Aligns the AI post-provider failure event to `RST-AI-002` / `provider`.
5. Preserves `error-detected` records as `RST-UNK-001` / `unknown` with an explicit insufficient-evidence description.
6. Rebuilds `source_error_code` and `source_reason` from strict allow-lists in the original event payload.

It does not insert new classification rows. It updates existing rows only. A second execution should leave the corrected values unchanged, but this must not be treated as permission to execute it twice.

## Historical migration source reconciliation

Production migration workflow run `49685452347` completed successfully on 16 December 2026 and recorded migrations `0006`, `0007` and `0008` in the production D1 migration ledger. The workflow independently pinned the source files used for that application:

- `0006_error_event_classifications.sql`: SHA-256 `da59e88f4eff2bace0e88a5fba6b6aa6dad5624ee9b38fd88a5ed2a3b44fe063`.
- `0007_daily_read_efficiency.sql`: SHA-256 `5aa5ace1abdc35222b90858999d062d2d3acf02ff7f7ba5d21597f91ddda4dcf`.
- `0008_remaining_heartbeat_read_paths.sql`: SHA-256 `cb6de3e451f5f2c8d1ab89ebdc9d343c3a81f61c8b9fd2cc421141d79c7f835c`.

At the base of PR #921, the production release branch contained the exact 0006 file but did not contain the already-applied 0007 and 0008 source files. PR #921 restores the exact 0007 and 0008 SQL from the reviewed migration source branch so the repository's numbered migration history matches the applied production history. This is source-history reconciliation only: these two migrations are already recorded as applied and must not be run again.

Migration 0007 adds bounded research/runtime/job-queue indexes and removes a redundant research index. Migration 0008 adds the remaining heartbeat, action-intent, running-job, pending-notification, retry-cursor and pending-reservation indexes.

## 2. Preconditions — all mandatory

Before any production execution:

- The owner has conditionally authorised migration 0009, subject to every safety and release gate in this runbook. This is authorisation to apply it once those gates are genuinely satisfied, not permission to bypass them or execute it now. No second approval is required once the documented gates are complete. Record the exact raw-file SHA-256, target database identity, reviewed execution method, and execution window in the execution evidence; if the migration SQL changes from the pinned candidate, stop and obtain fresh authorisation. Approval of PR #913 or a Worker deployment is not migration approval.
- Independently confirm that migrations 0006, 0007 and 0008 are each recorded exactly once in the target D1 migration ledger. They were applied by production workflow run `49685452347`; never re-run any of them. Never edit migration 0006.
- Confirm that the target is the Rusty production D1 database, not another project/database.
- Confirm account-wide D1 free-tier headroom and preserve the required reserve. If trustworthy headroom cannot be established, stop.
- Review the exact 0009 file at the approved commit and record its SHA-256. Any source change invalidates approval.
- Confirm the Worker release workflow remains separate and still refuses unexpected migration changes. Do not weaken that guard or add migration application to the Worker deployment workflow.
- Confirm the migration runner's partial-failure and transaction behaviour. Do not assume the whole file is atomic.
- Ensure the backup and restore artefacts can be stored outside Rusty's production D1/KV and without a paid service.

## 3. Mandatory pre-change snapshot

Use read-only access to export the complete rows that the migration may change, including the primary key and every column:

`record_type, event_record_id, heartbeat_id, error_code, error_description, error_category, severity, retryable, source_error_code, source_reason, classified_at`.

The snapshot query must use the same predicates as the 0009 updates, combined into one affected-row set. Include all rows that match any of the five classification-correction groups, **plus every row covered by the final source-metadata sanitisation UPDATE**:
- qualifying profile-check / missing-posts-tab corrections;
- worker-step-failed records;
- research-profile-failed / research-profile-execution-failed records;
- worker-step-finished AI provider failures;
- error-detected records currently classified as RST-UNK-001;
- every `heartbeat_event` classification row with exactly one matching `heartbeat_event` source row, because the final UPDATE recomputes `source_error_code` and `source_reason` for that full set.

The snapshot must be the union of all six sets, deduplicated by the classification row's primary key. Do not limit the export to rows whose values appear likely to change; preserve the complete pre-change values for every row the SQL statement can update.

Store the export as an immutable, access-controlled off-production artefact. Record its row count, export timestamp, target database identity, approved commit, and file checksum. Do not put the snapshot into Git, a public issue, a Moltbook post, or Rusty's production database.

If a complete, independently verifiable snapshot cannot be produced, **stop**.

## 4. Preflight evidence and expected changes

Before applying 0009, run read-only counts for each of the five classification-correction groups and the separate broad source-metadata sanitisation set, then record:
- rows matching each predicate;
- rows that would actually change (at least one target value differs);
- overlapping group membership;
- rows excluded because they contain a genuine identity-mismatch reason;
- total distinct rows in the snapshot;
- the number of rows in the broad sanitisation set whose derived source fields would actually change, separately from the number of rows the SQL statement will visit/update.

Check that each selected classification row has exactly one matching `rusty_runtime_records` row with `record_type='heartbeat_event'`. Investigate missing or duplicate source evidence; do not silently proceed.

Capture baseline distributions for `error_code`, `error_category`, and `severity`, plus explicit samples for each correction group. Samples must be redacted before inclusion in general release notes.

The reviewed SQL and the preflight queries must be tested against an offline copy/fixture, not production test writes.

## 5. Execution boundary

There is no dedicated 0009 workflow in the repository. Migration 0009 was applied through a separate manually gated Cloudflare D1 REST API batch process on 20 December 2026; it was not part of the Worker release workflow. The existing production Worker release workflow deliberately rejects migration changes other than the exact historical 0006 file and separately asserts that it does not apply D1 migrations.

Therefore:
- Do not merge PR #913 to try to apply 0009.
- Do not deploy the Worker as a way to apply 0009.
- Do not add `wrangler d1 migrations apply` to the Worker deployment workflow.
- The approved manual execution route used Cloudflare's D1 REST API batch endpoint, a fixed target database UUID, the exact migration SHA-256, a verified off-production snapshot, owner-confirmed Free-tier headroom, and preflight ledger/scope checks. It did not use the dashboard query editor or the Worker deployment workflow.
- Any future migration runner must be a separate, manually gated workflow/process with a fixed target, exact commit/checksum verification, free-tier preflight, backup verification, explicit approval, and post-run evidence. It must not run on ordinary pushes or PR events.

The manual route was exercised against the isolated D1 test database before production use. A deliberately failed batch, following a successful first statement, was independently read back and shown to have rolled back the first write. The production migration and ledger insert then ran together in one D1 REST batch transaction.

## 6. Post-application independent verification

After a separately authorised run, use an independent Cloudflare readback (not the migration runner's success message and not application logs) to verify:

1. The D1 migration ledger records 0009 exactly once, with the expected migration name.
2. Original migration 0006 remains recorded and unchanged.
3. Each update group now has the expected codes, categories, and descriptions.
4. Genuine identity mismatch records remain `configuration`.
5. `source_error_code` and `source_reason` contain only allow-listed values or NULL.
6. No original heartbeat event payload was changed; compare counts and checksums or equivalent immutable evidence.
7. The number of affected rows agrees with the preflight and post-run reconciliation.
8. No unrelated classification rows changed.

If any check fails or the runner reports partial completion, stop. Do not deploy the Worker. Preserve the evidence and use the approved restore plan.

## 7. Rollback / restore

Migration 0009 has no automatic inverse. Re-running 0006 is not a rollback.

The only acceptable restore is a reviewed, tested restoration from the pre-change snapshot:
- Restore the original values of `error_code`, `error_description`, `error_category`, `source_error_code`, and `source_reason` for each backed-up primary key.
- Use a guarded update matching both `record_type` and `event_record_id`; verify exactly one row is restored per snapshot row.
- Do not overwrite unrelated fields or original heartbeat payloads.
- Preserve the fact that 0009 was attempted/applied in the migration ledger; do not delete or falsify ledger history. Any future corrective migration must be separately reviewed and numbered forward.
- Verify restored values independently against the snapshot and record any rows that could not be restored.

The restore SQL/script was generated from the actual verified snapshot and tested against an isolated copy containing both pre- and post-migration values. All 263 classification rows returned to their exact original values, and all 263 original heartbeat payload fingerprints matched. No generic inverse SQL was used.

## 8. Separate Worker release gate

A successful 0009 application does not authorise or imply Worker deployment.

Only after independent D1 verification and a separate explicit Worker release approval may the normal controlled Worker release process be considered. That process must continue to verify the exact immutable candidate bundle, deployed Worker hash, 100% traffic allocation, and unchanged Cron schedule. After deployment, perform independent Cloudflare readback and observe a natural heartbeat. Do not replay heartbeats or simulate challenges.

Social Pulse actor-level relationship history remains **NOT AVAILABLE in live production** until an authorised Worker deployment and subsequent live telemetry independently demonstrate those fields.

## 9. Current decision

**APPLIED — 20 December 2026.** The mandatory preconditions were satisfied: exact SQL and target pinned; the complete 263-row snapshot and 263 source-payload fingerprints stored off-production; snapshot checksum and readback verified; real-data restore rehearsal passed; D1 REST batch rollback behaviour tested; and the owner confirmed sufficient Free-tier headroom. Migration 0009 was applied once, with the migration-ledger insert in the same atomic batch. Independent post-application readback passed.

This document records the review and execution evidence. Migration 0009 is applied and recorded exactly once in production D1. The Worker deployment remains a separate gate and was not triggered or performed by this migration.


## Backup destination restriction

The repository was verified public on 20 December 2026. Do not store a production D1 snapshot, restore payload, or sensitive derived checksum in this repository or its GitHub Actions artifacts. Those are not approved private backup storage. For migration 0009, the required private, access-controlled off-production backup was established in the owner's Neon Free-plan project and independently verified. This restriction remains in force for any future migration or backup.


## 10. Production application record — 20 December 2026

- Target: the existing production D1 database named `rusty-balls-v1-live`. The target UUID was fixed and independently checked before execution; it is intentionally not repeated in this public runbook.
- Exact source commit: `8b4e73bd57b1b46356034e221e11f0e208deb418`.
- Exact migration SQL SHA-256: `070334af1703c676a956a58bb91017ff4378dea78cf27243983318a03e735a98`.
- Pre-change backup: 263/263 classification rows, deduplicated by the composite primary key, plus 263 SHA-256 fingerprints of the corresponding original heartbeat payloads. The backup, manifest and sensitive snapshot checksum are held in the separate private Neon Free-plan backup branch; no row data or snapshot checksum is stored in this public repository.
- Snapshot readback and SHA-256 recomputation passed. The current production rows and payload fingerprints were rechecked against the snapshot immediately before application.
- Restore rehearsal: the exact 0009 SQL ran against an isolated D1 fixture populated with the backed-up records. All 263 rows restored to their exact original classification values; all 263 original heartbeat payload fingerprints matched; the isolated fixture was cleaned up.
- Transaction test: the D1 REST batch endpoint was tested with a forced second-statement failure. The first statement was rolled back and independent readback confirmed zero remaining probe rows.
- Production application: six exact migration UPDATE statements plus the `d1_migrations` ledger insert were executed in one D1 REST batch transaction. Per-statement changed-row counts were `37, 1, 0, 7, 1, 263, 1`. The first six values correspond to the five correction groups and broad source-metadata sanitisation; the final value is the single ledger insertion.
- Independent post-application readback confirmed all four migrations 0006–0009 are recorded exactly once; all 263 classification rows reconcile to the expected corrected values; 104 rows had at least one of the five corrected fields changed; all 72 identity-mismatch cases remain in the `configuration` category; 37 qualifying profile failures are now `public-readback`; source metadata satisfies the strict allow-lists; and all 263 original heartbeat payload fingerprints remain unchanged.
- No Worker deployment, migration replay, heartbeat replay, Moltbook action, production KV operation, or unrelated production change was performed.

**Do not rerun migration 0009.** Its source and execution evidence remain available for review; the private snapshot remains the tested restore source. Any later corrective data change must be separately reviewed and numbered forward.
