# Production D1 migration 0011 runner correction

**Recorded:** 2026-12-30T04:19:00Z UTC

## Failure and impact

The first guarded migration-0011 workflow run, [52677771469](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677771469), failed during checkout of the exact reviewed migration commit. The workflow file contained literal backslashes before GitHub Actions expression markers, so checkout received an invalid refspec.

The failure occurred before the toolchain checkout, migration staging, or any Cloudflare API call. Migration 0011 was not applied and production D1 remains on the migration-0010 index definition.

## Correction

Remove the literal backslashes before all GitHub Actions `${{ ... }}` expressions in `.github/workflows/apply-reviewed-rusty-d1-0011.yml`. This restores the exact SHA checkout, actor guard, and secret interpolation. The workflow remains restricted to one exact migration file and the already-reviewed Rusty production D1 database.

The corrected workflow must pass checkout, toolchain install, SHA-256 verification, migration application, and post-apply schema verification before migration 0011 is considered complete.


## Successful application and production plan verification — 2026-12-30T04:20:29Z UTC

The corrected guarded workflow [52677997669](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677997669) completed successfully at 04:19:58Z. It checked out the exact reviewed migration commit, installed the exact deployed Wrangler toolchain, verified the migration SHA-256, staged only migration 0011, applied it to Rusty's production D1 database, and verified the migration ledger and replacement index.

Independent read-only D1 verification at 04:20:29Z confirmed:
- Migration ledger contains `0011_pending_action_submission_order_index.sql`.
- `idx_rusty_runtime_pending_action_submissions` is now ordered by `record_type, created_at, record_id`, with the partial predicate restricted to prepared/started/receipt-saved action submissions.
- The held-job candidate CTE uses `idx_rusty_runtime_held_jobs_due`.
- The pending-submission candidate CTE uses `idx_rusty_runtime_pending_action_submissions`.
- Both production `EXPLAIN QUERY PLAN` checks reported zero D1 rows read and zero rows written. Neither plan showed a temporary sort for its bounded candidate window.

The first attempt (run 52677771469) failed at checkout because of escaped workflow expressions; it stopped before any Cloudflare API call. The corrected run is the only migration-0011 application. No application rows were rewritten and no Worker version or Cron schedule was changed.
