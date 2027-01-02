# 2027-01-02 — retired duplicate migration candidates

## Purpose

This register preserves the source-history decision for two branch-local migration candidates that reused migration numbers already occupied by canonical production migrations. They were removed from `migrations/` so the candidate has one migration file per ID.

## Retired files

| Retired path | What it contained | Canonical replacement / coverage |
|---|---|---|
| `migrations/0010_pending_action_submissions_index.sql` | Partial index for pending public-action submission rows, ordered by `created_at, record_id`. | Covered by canonical `migrations/0010_d1_recovery_path_indexes.sql` and final ordering in `migrations/0011_pending_action_submission_order_index.sql`. |
| `migrations/0011_recoverable_held_jobs_due_index.sql` | Partial index for held-job recovery ordering. | Covered by canonical `migrations/0010_d1_recovery_path_indexes.sql`. |

The removed file contents remain recoverable from the Git commit history. They are not retained as active SQL fixtures because the canonical migration sequence already creates the required indexes and the test helper now applies the canonical files directly.

## Verified canonical file identities

At candidate head `dfe4d4509e8c2609847ffa5ea84fa3a26925a663`, the candidate blob SHAs exactly match `main`:

- `0010_d1_recovery_path_indexes.sql`: `dccb85ea0dc0a33b87e2302dfb4c29a990b40a3f`
- `0011_pending_action_submission_order_index.sql`: `ab8188ff7a1c94e1c1c042e5da0444473d2d923a`
- `0012_research_scan_cursors_and_generations.sql`: `70b27786d4cef55c77d436bf4f7a4347fba162c9`
- `0013_rusty_terminal_job_updated_index.sql`: `510d0639d306983a2a4daec706bfd81016bb4161`

The test helper `tests/helpers/d1.js` now applies canonical migrations 0010–0013 in order. No production migration was executed or reapplied.

## Status

- Duplicate migration-number source files: **retired from active migration directory**.
- Canonical migration IDs 0010–0013: **one file per ID; exact blob match to main**.
- Production ledger: unchanged; prior read-only evidence only.
- New public-action fence: remains an evidence-only proposal outside `migrations/` and is not approved or activated.
