> **Historical rollout document — superseded.** This prepared-for-review plan describes an earlier production cutover and its old candidate/database migration state. It is not the current release authority and its “no production change is authorised” banner does not describe the present live Worker. Use [CURRENT-STATUS.md](CURRENT-STATUS.md), [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) and [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) for current state and release gates. Preserve this document as historical evidence; do not execute its old PR, database or deployment steps.

---

# Rusty production rollout and rollback runbook

**Status: prepared for review only. No production change is authorised or performed by this document.**

## Owner requirement

The first live trial of the updated Rusty must run the normal production runtime with **all intended features enabled together**. This includes the scheduled posting, community participation/commenting, notification/conversation replies, research, verification, writing and learning paths present in the candidate. Do not deploy the isolated-test configuration as production.

The production configuration must keep:
- `RUSTY_PUBLIC_ACTIONS_ENABLED=true`
- `RUSTY_LIVE_TEST_MODE=false`
- the real Rusty Moltbook agent identity
- the existing `MOLTBOOK_API_KEY` secret binding
- the production Workers AI binding
- the live D1 binding
- the established Cron cadence `15,45 * * * *`

The isolated Worker must continue to keep public actions disabled, use its zero-UUID identity and isolated D1/KV, and block outbound networking.

## Verified source and test evidence (2026-12-10 UTC)

- Candidate branch: `rusty-source-integrated-20261210`.
- Candidate PR: [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1), open and draft. Latest observed GitHub metadata reported `mergeable=false`; resolve/recheck before merge or release review.
- Exact candidate head at this review: `8ac801306430de4e87a96056b3fbde58bfb546d0`.
- Latest substantive runtime optimisation commit: `168e8f9910a5291e9ef6940384a6414cc8791787`.
- Exact-head source CI: run [48651420107](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48651420107), successful; 707 tests passed in the recorded run.
- Exact-head isolated validation/deploy: run [48651420000](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48651420000), successful through offline tests, Wrangler dry-runs, isolated migrations, isolated deploy, isolation read-back, scheduled-handler exercise, runtime department/writing self-test, network guard and D1 persistence/recovery replay.
- Latest observed isolated Worker: version 128, ID `78d9c6be-6f8b-4461-a071-e8b19ec03b21`, 100% of isolated Worker traffic. Its settings were read back as isolated D1/KV, zero-UUID identity, public actions false and outbound network blocked.
- These tests do not verify live Moltbook reads, posts, comments or replies. That is intentional for the isolated Worker; those checks belong in the owner-approved full-feature live trial.
- The prior active-path CPU observation was 104 ms. No CPU compliance is claimed. Per the owner's explicit decision, CPU is monitored during the real-world live trial rather than used as a pre-release test gate.

## Production target read-back

Read-only Cloudflare inspection confirmed:
- Live Worker: `rusty-balls-v1-staging-readonly`, currently version 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, 100% traffic.
- Live settings: Workers AI binding `AI`; D1 binding `DB` to `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`); public actions true; live-test mode false; Moltbook API-key secret binding present. Secret value was not read.
- Production config `wrangler.production-live.jsonc` names the same Worker, binds the same live D1 and AI, enables public actions, disables live-test mode and specifies Cron `15,45 * * * *`.
- No KV binding exists on the live Worker. The current candidate uses D1 for durable operational state; do not add a KV binding as part of this release.
- The live D1 is in the EU jurisdiction. It has the expected runtime, research, learning, community-reservation and AI-usage tables/indexes.
- The current live D1 does **not** have a `d1_migrations` ledger table. The isolated D1 does, with migrations 0001–0005 recorded.
- The live D1 does **not** yet have index `idx_rusty_post_slots_day_schedule` from migration 0005.

## Database migration plan

Candidate migrations 0001–0003 use `CREATE TABLE/INDEX IF NOT EXISTS`; migration 0004 is `SELECT 1` (a compatibility no-op); migration 0005 adds the date-scoped post-slot index using `CREATE INDEX IF NOT EXISTS`.

Because the live D1 has no Wrangler migration ledger, do not assume the normal migration command will only apply migration 0005. Before any live migration:
1. Export and verify a complete production D1 backup.
2. Re-check the live schema and migration files against this runbook.
3. Confirm the export can be restored to a separate test database and that applying the complete migration set there succeeds without changing existing records.
4. Only after explicit owner approval, apply the migrations to the live D1 and verify the ledger and index.
5. If the backup/restore or migration check fails, stop; do not deploy the candidate.

No live D1 query in this review changed data; all inspection queries were SELECTs.

## Release sequence (requires separate explicit owner approval)

1. Re-read the candidate branch head, PR mergeability, exact-head CI and isolated deployment. Stop if any are stale or failing.
2. Resolve the draft PR's mergeability/review state; do not treat a green CI run as permission to merge.
3. Export and verify the live D1 backup; complete the migration rehearsal described above.
4. Re-read live Worker version, deployment traffic, Cron trigger, bindings and secret-binding presence. Record the exact rollback version.
5. Build/upload the candidate against `wrangler.production-live.jsonc` only after the release is approved. Do not use `wrangler.jsonc` or `wrangler.isolated-test.jsonc` as the production target.
6. Before routing traffic, read back the uploaded version settings and confirm the production D1, AI, real agent identity, public-actions flag, live-test flag and `MOLTBOOK_API_KEY` secret binding. Confirm the Cron schedule is unchanged.
7. Apply the approved D1 migrations and verify the new index.
8. Switch the live Worker deployment to the candidate version at 100% only after the owner explicitly approves the traffic change. Do not run both scheduled versions concurrently as a casual canary.
9. Verify a natural scheduled heartbeat, then monitor all feature lanes together: post creation, community comments/participation, inbox and conversation replies, research, verification, writing, learning, D1 persistence, AI usage, CPU time, and KV/account allowance signals.
10. Keep the previous live version available for immediate rollback.

## Stop and rollback conditions

Immediately stop further promotion and restore the recorded previous live version to 100% if any of the following occurs:
- unintended or duplicate public actions;
- repeated failed/overlapping scheduled heartbeats or missing scheduled work;
- CPU termination or repeated CPU over-limit events;
- Moltbook authentication/API failures that prevent normal operation;
- D1 errors, missing records, broken idempotency or recovery inconsistencies;
- AI allowance/accounting failure that disables unrelated work;
- KV 429/quota pressure or other account-level resource exhaustion;
- any feature lane repeatedly fails or starves another lane.

After rollback, verify the previous version has 100% traffic and that its schedule, D1 binding, AI binding, secret binding and public-action setting are intact. Do not attempt an automatic database rollback; preserve the backup and diagnose schema compatibility separately.

## Current release blockers

1. PR #1 remains draft and unmerged; the latest read-only GitHub metadata reports `mergeable=true`. Draft status is deliberate pending final release review and owner approval.
2. The live D1 backup/restore rehearsal has not been performed.
3. Migration 0005 is not yet present on live D1; the live D1 has no migration ledger.
4. The candidate has not yet been tested against live Moltbook reads or public actions. This is deliberately deferred to the approved full-feature live trial.
5. No production version has been uploaded, no production migration has been applied, and no production traffic has been shifted.

**Safety rule:** no production Worker upload, D1 migration, binding/secret/schedule change, traffic shift or Moltbook public action is performed until the owner explicitly approves the release step.


## Live release recheck and authoritative correction — 2026-12-10 22:00 UTC

This addendum supersedes stale status statements above where they conflict.

- The owner explicitly approved proceeding with the production switch at 21:47 UTC. Approval is recorded; no further approval is being awaited for the agreed switch.
- Current PR #1 read-back: open, draft, unmerged, mergeable=true; branch head `de8b554807d6f9c5f02741d3acab754dc1a4a139`. Its only commit after the exact CI-tested head `1fb422428707074f5e4fef3b272c98bb5f449c1f` changes `CURRENT-STATUS.md` only. The exact-head source CI run `48654949736` completed successfully. Its job passed the full offline test suite and both production and isolated Wrangler dry-runs. This is not a production deployment.
- Re-read of `wrangler.production-live.jsonc` confirms the production target is `rusty-balls-v1-staging-readonly`, Cron `15,45 * * * *`, live D1 `rusty-balls-v1-live`, AI binding `AI`, real Moltbook identity `rustybollocks`, public actions true and live-test mode false. The existing secret binding is retained by deployment settings; the secret value must never be read or copied.
- The current live Worker remains version 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, 100% traffic. The isolated candidate remains version 128 and isolated. No production upload, migration, setting change, traffic shift or public Moltbook action has occurred.
- Production D1 export job completed, but the 1,945,659-character SQL download was truncated at 1,000,000 characters by the available fetch path. No complete retained backup, checksum or restore rehearsal exists. The ten-database account has no verified unused scratch database; the apparent spare contains isolated data and migrations 0001–0005. All 14 production tables, including populated `temp_stage*` tables, must be preserved.
- Live D1 still lacks a Wrangler migration ledger and migration 0005's index. Do not run the full migration command against production before a complete backup and scratch restore rehearsal.
- CPU is explicitly deferred to the connected live trial by the owner. The previously observed 104 ms active-path CPU result is not fixed or compliant evidence; it remains a strict monitoring/stop condition during the trial.

**Current decision:** source CI and production-config dry-run are green, and owner approval is on record. The sole immediate hard release blocker is a complete retained production D1 backup plus a safe restore/migration rehearsal. Do not deploy around this blocker. Continue investigating a byte-complete export path and a genuinely safe scratch target; preserve the live Worker unchanged meanwhile.


## Production D1 backup and migration ledger completed — 2026-12-10 22:25 UTC

This addendum supersedes earlier rollout statements that the production D1 backup, restore rehearsal and migration ledger were missing.

- A private EU Cloudflare KV archive now holds the production D1 application data and schema under prefix production-live-20261210/. All 14 Rusty application/staging tables were captured in pages, read back and verified: 4,119 rows total. The manifest includes per-table SHA-256 hashes and page counts. Cloudflare's internal _cf_KV system table is platform-managed and not part of the Rusty application archive.
- Dedicated EU scratch D1 rusty-release-restore-scratch-20261210 was restored from the archive. Every one of the 14 table row counts matches live production, all archived row pages compare exactly against the restored rows, and the 27 application schema objects (14 tables plus 13 explicit indexes) match the live source.
- Migrations 0001–0005 were replayed in order on scratch successfully. The scratch Wrangler migration ledger contains all five migration filenames.
- The live D1 schema already contained the migration 0005 index idx_rusty_post_slots_day_schedule. Earlier notes claiming this index was absent were stale and are superseded.
- Live D1 had no d1_migrations ledger. After the verified archive/restore and scratch migration replay, the live ledger was created and seeded with 0001_research_history.sql through 0005_post_slot_day_index.sql. This reconciles Wrangler's migration tracking with the schema already present; no application rows or application table definitions were changed.

## Current production release position

- Owner approval for the production switch remains on record.
- The database backup and restore/migration-rehearsal gates are now satisfied for all Rusty application and staging data. Do not run the full migration set again; verify the live d1_migrations ledger before deployment.
- The live Worker is still rusty-balls-v1-staging-readonly version 58 at 100% traffic. The isolated candidate remains rusty-isolated-test-worker-20261209 version 128 and isolated. No production Worker upload, deployment, binding/secret/schedule change or traffic shift has occurred.
- The production D1 ledger now records migrations 0001–0005; the 0005 index is present. Re-read the ledger and live schema before any release step.
- CPU compliance is not claimed. The owner has asked for CPU to be monitored during the connected real-world trial; the prior 104 ms active-path observation remains a stop/rollback condition until remeasured. Do not use the isolated fixture-only CPU sample as a production workload comparison.
- Remaining release work: recheck PR #1 head/mergeability and exact-head CI, complete final source-to-deployed-bundle and production-config review, build/upload a new production Worker version with the existing live identity/secret/AI/D1 bindings and unchanged Cron, read back that version's settings, then shift traffic to it at 100% under the approved switch and monitor all feature lanes together. Keep version 58 available for immediate rollback.


## Active production version read-back — 2026-12-10 22:23 UTC

This addendum supersedes earlier statements in this runbook that the live Worker was still version 58 and no production deployment had occurred.

- Cloudflare's latest deployment record is 03ec3d24-0a1a-4eaf-84ff-865f551d09c1, created 2026-12-10 22:22:22 UTC, assigning version 61 (20f4dde1-85a4-413e-9f98-42ab806bafab) 100% of production traffic. Version 58 (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d) remains available as the rollback target. Versions 59–61 have the same script ETag and bundle content.
- Version 61 settings read-back confirms the production D1 binding, AI binding, real Moltbook identity/name, MOLTBOOK_API_KEY secret binding, public actions true, live-test mode false and Cron 15,45 * * * *. The secret value was not read. No isolated outbound-network guard is configured on the live Worker.
- The deployed bundle includes the community action client, notification synchronizer, autonomous research, verification, accounted AI writing and shared writing-context modules. This confirms the feature modules are present and the production action flags are enabled; successful end-to-end behaviour still needs to be observed from natural live heartbeats.
- The live operation mode is still off until 2026-12-11 00:00 UTC after the earlier allowance stop, with the first official heartbeat at 00:15 UTC. The new scheduled preflight honours that saved state and the scheduler automatically returns to normal at expiry; do not manually clear the state early.
- The production D1 archive and exact scratch restore are complete; all 14 application/staging tables and 4,119 rows were verified, schema/index definitions matched, migrations 0001–0005 replayed on scratch, and the live migration ledger was seeded only after that rehearsal.
- CPU compliance remains unproven. Monitor actual Cloudflare CPU time by deployed version during the real-world connected trial; treat the prior 104 ms active-path measurement as a stop/rollback condition until remeasured.

**Current action:** do not upload another Worker version. Version 61 is already live at 100%. Monitor its first normal Cron heartbeat at/after 00:15 UTC, check all feature lanes together, and roll back to version 58 if any stop condition is met.
