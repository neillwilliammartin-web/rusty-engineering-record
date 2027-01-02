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

## Acceptance and boundaries

- Source lineage: all migration IDs 0001–0013 have one canonical file in the candidate source tree.
- Production state: relies only on the previously recorded read-only ledger verification; no new live D1 query is performed here.
- Migration execution: none. Migrations 0010–0013 are not rerun.
- New fence migration: not created or applied in this reconciliation. It must be separately reviewed and numbered after 0013.
- Exact-head CI: must be rerun after this source change; the preceding exact head `fb9f184ce166ac57bc934c9f3df0dafa5d559eff` was fully green but is no longer the final candidate after migration-file alignment.

## Evidence of previous green candidate

- Source CI: `53225937570`
- Fast PR feedback: `53225937588`
- Offline verification: `53225937618`
- First-pass writing: `53225937635`
- Offline CPU profile: `53225937589`
- Full offline suite: 3,299 passed, 0 failed.
- Reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest artifact and isolated D1/KV/DO-host dry-runs passed.

## Safety

No production D1/KV/DO/AI/Workflow resource, migration, fence activation, binding, seed, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was changed.
