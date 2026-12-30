# Production D1 migration 0010 source-of-truth record

**Recorded:** 2026-12-30T04:18:00Z

## Change

The exact forward-only migration `migrations/0010_d1_recovery_path_indexes.sql` is maintained on the repository's `main` branch and was applied separately to Rusty's production D1 database at 2026-12-30T04:02Z.

It adds two partial indexes only:
- `idx_rusty_runtime_held_jobs_due`
- `idx_rusty_runtime_pending_action_submissions`

## Production evidence

The migration was applied by the guarded workflow and both indexes were verified in production with read-only schema inspection. The public-history index from migration 0007 was also verified present. Post-migration EXPLAIN checks confirmed both recovery queries use their intended indexes.

## Worker release separation

The consolidated Worker release candidate intentionally **does not include or apply migration 0010**. The production release workflow explicitly rejects any changed file under `migrations/` and contains no D1 migration command. The candidate's offline test fixtures mirror the already-applied production indexes directly in SQLite; this does not add a migration to the Worker release.

The migration source remains on `main` as the durable source of truth. Production schema changes remain separately reviewed and separately applied.
