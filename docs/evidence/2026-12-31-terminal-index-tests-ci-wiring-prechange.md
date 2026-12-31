# Migration 0013 regression CI coverage — pre-change audit

**Recorded:** 2026-12-31T03:25:00Z UTC  
**PR:** #1635  
**Reviewed head:** `856075e83257bb8c183e1d0bad943e1da41d26e6`

## Finding

The migration PR contains three dedicated offline regression files:
- `tests/migrations/d1-terminal-job-updated-index.test.js`
- `tests/scripts/verify-rusty-d1-terminal-index-migration-preflight.test.js`
- `tests/scripts/rusty-d1-terminal-index-migration-workflow.test.js`

The exact PR source-CI run `52893395244` passed the workflow's current selected checks, but its job log confirms these three new tests were not invoked. The full npm suite is skipped on this documentation/migration branch because it has no package lockfile. Therefore the migration's own index plan, account-wide reserve preflight and manual-only approval workflow are not yet covered by an executed CI step.

## Planned correction

Add one explicit Node built-in test step to `.github/workflows/rusty-source-ci.yml` that runs all three migration-specific test files before any production credentials or Cloudflare access. Keep the migration workflow manual-only and preserve the exact SQL hash pin. Re-run source CI on the updated PR head and confirm the new test step executes and passes.

## Safety

Repository-only CI wiring and evidence. No live D1 query, Cloudflare API call, production migration, Workflow dispatch, Worker deployment, synthetic heartbeat or public Moltbook action.


## 2026-12-31T03:25:30Z UTC — migration-specific CI tests wired

Added an explicit pre-Cloudflare source-CI step that runs all three migration 0013 offline regressions with Node's built-in test runner. The test files validate the partial index's SQLite query plan and state scope, account-wide reserve/index-build preflight failure modes, and the manual-only exact-phrase/hash-pinned workflow. This step executes even when the documentation/migration branch has no package lockfile and the full npm suite is skipped.

No production query, migration, Workflow dispatch, Worker deployment or public action occurred. Exact-head CI must pass before treating the migration PR as validated.


## 2026-12-31T03:27:00Z UTC — first execution found a test-only workflow syntax mismatch

The new CI step executed all three migration 0013 regression files. Two completed, while the workflow-structure test failed because its assertion expected YAML key syntax `migrations_dir:`. The actual workflow writes a JSONC config heredoc, where the correct syntax is `"migrations_dir":`. The workflow itself contains the expected one-file staging path; this was an assertion mismatch, not a missing migration directory or a production action.

Correction: match the JSONC property spelling exactly. Re-run the same explicit pre-Cloudflare migration test step and verify all tests pass.


## 2026-12-31T03:28:00Z UTC — exact terminal-index definition guard

A safety review found that the migration workflow verified the index name and query-plan use, but did not prove that an index with that name had the exact reviewed partial predicate and column ordering. Because `CREATE INDEX IF NOT EXISTS` would silently leave a pre-existing wrong definition unchanged, name-only verification was insufficient.

The preflight now reads any existing `sqlite_master.sql` definition and refuses to proceed unless it matches the exact normalized migration definition. Post-apply verification checks the exact stored definition as well as the migration ledger, index name and EXPLAIN access path. Two offline tests cover acceptance of the exact existing definition and refusal of a mismatched definition. No production query or migration was run.
