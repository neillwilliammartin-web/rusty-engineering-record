# Controlled application plan for Rusty D1 migration 0010

**Recorded:** 2026-12-30T03:57:00Z  
**Target:** `rusty-balls-v1-live` only  
**Reviewed migration source:** commit `43050f803f7639f5cb6d918b2866274b2ad2ecdb`  
**Production schema status at review:** migration 0010 absent; no schema write performed by this review.

## Fresh resource evidence

At 2026-12-30T03:53:07Z, read-only account-wide D1 Insights reported 365,211 rows read and 3,942 rows written for the UTC day. The account inventory was complete at 10 of 10 databases. The primary Rusty database was 148,078,592 bytes.

Read-only checks against Rusty's production database established:
- The two migration 0010 indexes were absent from `sqlite_master`.
- The latest recorded migration was `0009_error_classification_public_readback_fix.sql`.
- `rusty_runtime_records` contained 20,465 rows.
- The partial held-job index would cover 307 rows.
- The partial pending-action-submission index would cover 74 rows.

The proposed index build therefore has a 20,465-row source table and 381 currently matching rows across the two partial indexes. These are observations, not a provider-guaranteed exact migration cost. The current daily usage leaves substantial room below the 3.75m-read / 75k-write working ceilings.

## Controlled operation

A dedicated GitHub Actions workflow applies only the reviewed `0010_d1_recovery_path_indexes.sql` from the immutable reviewed merge commit. It stages exactly one SQL file, uses Wrangler's migration runner to preserve the D1 migration history, and verifies the migration record plus both index definitions afterwards.

The temporary Wrangler config names only the existing Rusty production database ID. No other database, project, Worker, schedule, or Moltbook state is targeted.

## Release gate

The migration is a separate schema operation and is not part of the Worker release PR. After the workflow completes, read-only verification must confirm both indexes and migration 0010 are present. The D1 governor Worker candidate must remain unreleased until the account-usage poller has also completed a natural scheduled run successfully and all exact candidate checks pass.

No production D1 write is performed by this plan file itself.


## Application result — 2026-12-30T04:02:10Z UTC

**Status: applied and independently verified.**

The guarded migration workflow run [52675610715](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52675610715) completed successfully at 04:02:10Z. It:
1. Checked out the exact reviewed migration commit `43050f803f7639f5cb6d918b2866274b2ad2ecdb`.
2. Installed the exact deployed Wrangler toolchain from release commit `b5e0248095ff46fc4933b48b5b759b023c206d50` (Wrangler 4.172.1).
3. Staged only `0010_d1_recovery_path_indexes.sql`.
4. Applied migration 0010 to `rusty-balls-v1-live`.
5. Verified the migration ledger entry and both partial index names.

An independent read-only D1 check immediately afterwards returned all three expected records: migration `0010_d1_recovery_path_indexes.sql`, `idx_rusty_runtime_held_jobs_due`, and `idx_rusty_runtime_pending_action_submissions`. That verification read 56 rows and wrote zero.

The two earlier runner attempts (runs 52675310926 and 52675461734) failed during dependency installation, before migration staging or any Cloudflare D1 API call. They did not change production D1.

**Scope confirmation:** only Rusty's existing production D1 database was targeted. No application rows were rewritten, no other database was touched, and no Worker version or Cron schedule was changed.


## Post-migration query-plan verification — 2026-12-30T04:03:12Z UTC

Read-only production `EXPLAIN QUERY PLAN` was run for both affected recovery queries after migration 0010:

- Held-job recovery now starts with `SEARCH job USING INDEX idx_rusty_runtime_held_jobs_due (record_type=? AND state=?)`.
- Pending public-action submission recovery now starts with `SEARCH submission USING INDEX idx_rusty_runtime_pending_action_submissions (record_type=? AND state=?)`.
- Their intent, job, outcome and submission owner lookups use the runtime-record primary-key index.
- Both plans retain a temporary sort for their final ordering; no full runtime-record table scan was shown.
- Both live EXPLAIN calls reported zero D1 rows read and zero rows written.

This confirms that migration 0010 changed the two intended access paths in production, not merely that the index names exist.
