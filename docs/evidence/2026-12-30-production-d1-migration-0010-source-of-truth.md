# Production D1 migration 0010 source-of-truth record

**Recorded:** 2026-12-30T04:18:00Z

## Change

The exact forward-only migration `migrations/0010_d1_recovery_path_indexes.sql` is included in the consolidated Rusty release candidate so the repository matches the schema change already applied to the production Rusty D1 database.

It adds two partial indexes only:
- `idx_rusty_runtime_held_jobs_due`
- `idx_rusty_runtime_pending_action_submissions`

## Production evidence

The migration was applied separately at 2026-12-30T04:02Z and both indexes were verified in production with read-only schema inspection. The public-history index from migration 0007 was also verified present.

## Safety

This commit adds the migration source to Git only. It does not execute DDL, rerun the migration, write production D1 data, or deploy a Worker. The existing controlled release workflow continues to exclude production D1 migrations.
