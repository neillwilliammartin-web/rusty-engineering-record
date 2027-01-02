# 2027-01-02 — migration source lineage reconciliation

## Finding

The candidate branch contained migration files 0010 and 0011 whose contents differed from the canonical files on `main`. The existing production read-only evidence records migration ledger IDs 1–13 as applied, including migration 0012 on 31 Dec at 02:58:44 UTC and migration 0013 on 31 Dec at 03:43:57 UTC.

Keeping alternate SQL under the same migration IDs would leave the candidate source history inconsistent with the production ledger and make the next migration number unsafe.

## Reconciliation

The candidate branch is being aligned to the canonical `main` source for:

- `migrations/0010_d1_recovery_path_indexes.sql`
- `migrations/0011_pending_action_submission_order_index.sql`
- `migrations/0012_research_scan_cursors_and_generations.sql`
- `migrations/0013_rusty_terminal_job_updated_index.sql`

Existing migration files 0001–0009 remain unchanged. The four canonical files are copied byte-for-byte from `main`; no SQL is executed by this work.

## Duplicate candidate retirement

Two branch-local files reused IDs 0010 and 0011 (`0010_pending_action_submissions_index.sql` and `0011_recoverable_held_jobs_due_index.sql`). They have now been removed from the active migration directory; the test helper applies the canonical 0010/0011 files from `main` instead. The removed candidates are registered in `docs/evidence/2027-01-02-retired-duplicate-migration-candidates.md`; their contents remain in Git history. Candidate and `main` blob SHAs for canonical 0010–0013 were checked and match exactly.

## Acceptance and boundaries

- Source lineage: all migration IDs 0001–0013 have one canonical file in the candidate source tree.
- Production state: relies only on the previously recorded read-only ledger verification; no new live D1 query is performed here.
- Migration execution: none. Migrations 0010–0013 are not rerun.
- New fence migration: not created or applied in this reconciliation. It must be separately reviewed and numbered after 0013.
- Exact-head CI: all five required workflows passed after this source change on exact PR head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5`: Source CI `53226443294`, fast PR feedback `53226443236`, offline verification `53226443275`, first-pass writing `53226443304`, offline CPU profile `53226443260`. Source CI passed 3,299 tests, one-day AI replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run and isolated D1/KV/DO-host dry-runs.

## Evidence of previous green candidate

- Source CI: `53225937570`
- Fast PR feedback: `53225937588`
- Offline verification: `53225937618`
- First-pass writing: `53225937635`
- Offline CPU profile: `53225937589`
- Full offline suite: 3,299 passed, 0 failed.
- Reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest artifact and isolated D1/KV/DO-host dry-runs passed.

## Result

- Migration source lineage job: **100% offline / 0% production change**.
- Exact PR head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5` is fully green across all five required workflows.
- The next production fence migration must be a new, separately reviewed migration numbered after 0013; it has not been created or applied.

## Safety

No production D1/KV/DO/AI/Workflow resource, migration, fence activation, binding, seed, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was changed.


## 2027-01-02T01:12:00Z UTC — duplicate migration IDs retired and guard added

- Two branch-local files that reused migration IDs 0010 and 0011 were removed from the active `migrations/` directory: `0010_pending_action_submissions_index.sql` and `0011_recoverable_held_jobs_due_index.sql`. Their names and replacement coverage are registered in `docs/evidence/2027-01-02-retired-duplicate-migration-candidates.md`; prior contents remain in Git history.
- `tests/helpers/d1.js` now applies canonical migrations 0010, 0011, 0012 and 0013 in order. The canonical candidate blob SHAs were compared directly with `main` and matched exactly for all four files.
- Added `tests/persistence/migration-source-lineage.test.js` to fail if duplicate numeric IDs return, canonical filenames change unexpectedly, the D1 helper reverts to retired candidates, or an unapproved 0014 enters the active migration directory.
- Job 15 remains **100% offline / 0% production change**. This is source/test-only; no production migration or D1 query was run. Exact-head CI after the guard test remains pending.
