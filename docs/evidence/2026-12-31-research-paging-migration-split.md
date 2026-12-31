# Research paging migration split and release-sequence correction

**Recorded:** 2026-12-31T01:35:49.215Z UTC  
**Worker candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Separate schema PR:** #1634, branch `migration/rusty-d1-research-paging-0012`

## Finding

The Worker candidate previously added `migrations/0010_research_scan_cursors_and_generations.sql`. This sequence number conflicts with the established production migration history:

- `0010_d1_recovery_path_indexes.sql` is recorded as applied to production in `docs/evidence/2026-12-30-production-d1-migration-0010-source-of-truth.md`.
- `0011_pending_action_submission_order_index.sql` is recorded as applied to production in `docs/evidence/2026-12-30-d1-pending-action-index-migration.md`.

A different SQL file with the same 0010 prefix must not be treated as a new migration. The paging schema is now assigned the next sequence number, 0012.

## Changes

- Removed the colliding 0010 paging migration from PR #1611.
- Moved its byte-identical SQL into `tests/fixtures/d1/research-scan-cursors-and-generations.sql`, so the Worker candidate's offline SQLite tests can continue to exercise the required schema without changing the production release migration set.
- Updated `tests/helpers/d1.js` to use the test-only fixture.
- Prepared PR #1634 with `migrations/0012_research_scan_cursors_and_generations.sql`.
- Added a manual-only migration workflow requiring the exact approval phrase, exact commit checkout, SHA-256 verification, one-file staging and post-apply schema verification. It is not dispatchable by this assistant without fresh owner approval; no dispatch has occurred.

## Current safety position

- No production D1 query, migration, schema change, Worker deployment, Workflow dispatch or public Moltbook action was performed.
- PR #1611 remains the Worker candidate; its release workflow rejects migration-file changes.
- PR #1634 is a separate draft schema candidate. The migration has not been applied.
- This resolves the sequence collision and separates schema activation from Worker deployment. It does not yet prove the D1 account-wide tail or universal per-query maximum-cost enforcement; those remain independent release gates.


## Composite history ordering indexes — 2026-12-31T01:38:09.623Z UTC

A further offline plan review found two ordered history reads whose existing indexes did not include the stable ID tie-breaker:

- Research records by lane order by `created_at DESC, id DESC`; the old lane index ended at `created_at`.
- Learning records order by `observed_at DESC, id DESC`; the old learning index ended at `observed_at`.

Migration 0012 now replaces each shorter prefix index with a composite index:
- `idx_rusty_research_lane_created_id(lane, created_at DESC, id DESC)`
- `idx_rusty_learning_observed_id(observed_at DESC, id DESC)`

The old prefix indexes are dropped in the same migration to avoid retaining redundant write/storage cost. The offline schema fixture is byte-for-byte identical to the migration. A new SQLite `EXPLAIN QUERY PLAN` regression asserts both exact indexes are used and neither query requires a temporary ORDER BY B-tree.

The migration workflow's SHA-256 and post-apply verification were updated to check both indexes plus the paging tables and four generation triggers. The workflow remains manual-only and has not been dispatched. This is candidate/source work only; no live D1 operation occurred.
