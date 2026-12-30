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
