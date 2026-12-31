# Migration 0013 post-apply verification repair — implementation audit

- timestamp_utc: 2026-12-31T03:47:07.084Z
- event_type: implementation patch
- branch: fix/rusty-d1-0013-readonly-verification-20261231
- base: cb8d021a37207ac9932770f5f981008bd37be7d3

## Changes

- Added a separate manual-only owner-gated workflow for read-only production verification of the already-applied migration 0013.
- Added a deterministic verifier that reports which readback condition failed instead of hiding the failure behind a compound jq expression.
- Added fixtures for success, missing migration ledger, incorrect index definition, missing index use in the query plan, and malformed provider responses.
- The verification workflow contains only SELECT and EXPLAIN QUERY PLAN statements. It does not apply migrations, deploy Workers, dispatch runtime workflows, or perform public Moltbook actions.
- No production Cloudflare call or D1 query was performed during this patch.

## Required next gate

A fresh explicit owner approval is required before manually dispatching the read-only verification workflow. Do not rerun the migration-apply workflow.

## Post-validation checkpoint

- timestamp_utc: 2026-12-31T03:49:43.547Z
- exact PR head tested: 01a733cf4704f56c2e4ba7222633dcb17d5260e3
- GitHub Actions source CI run: 52896582035 — completed successfully.
- The new readback verifier tests and read-only workflow-policy tests both passed in step 7.
- Existing terminal-index migration/preflight regressions passed in step 6.
- The workflow YAML safety validation passed in step 9.
- The full npm test suite, production/isolated build dry-runs and artifact checks were skipped because this repository baseline has no package-lock.json; therefore the green Source CI result is not a claim that those skipped checks ran.
- PR #1640 remains draft/open/unmerged. No live D1 readback, migration rerun, Worker deployment, or public Moltbook action was performed.
- Next gate: fresh explicit owner approval before dispatching the new read-only verification workflow. The exact original post-apply failure remains undiagnosed until a read-only production response is available.

## Merge checkpoint

- timestamp_utc: 2026-12-31T03:50:40.139Z
- PR #1640 was merged to `main` as `a854adbf4cf9d812443fbdca2ea95749ad7534c7`.
- The manual-only read-only verification workflow is now present on the default branch: `.github/workflows/verify-reviewed-rusty-d1-0013.yml`.
- Exact tested PR source head: `01a733cf4704f56c2e4ba7222633dcb17d5260e3`; the only later PR-head change before merge was this evidence document.
- Merge-triggered Source CI run 52896759375 was in progress at the time of this record. The production release workflow is restricted to pushes on `rusty-production-release-20261211`; this merge targeted `main` and did not dispatch a Worker deployment.
- PR #1611 remains draft/open/unmerged. No Worker deployment or public Moltbook action was started.
- The new read-only production verifier has **not** been dispatched. It requires fresh explicit owner approval; do not rerun the migration-apply workflow.

## Merge-triggered validation close-out

- timestamp_utc: 2026-12-31T03:50:57.357Z
- Source CI run 52896759375 on merge commit `a854adbf4cf9d812443fbdca2ea95749ad7534c7` completed successfully.
- The terminal migration/preflight tests, new post-apply readback tests, read-only workflow policy tests and workflow YAML checks all passed.
- The full npm suite and build/artifact dry-runs were skipped because no package-lock.json exists on this baseline.
- This was a repository workflow/test/documentation change on `main`; the controlled production release workflow is restricted to pushes on `rusty-production-release-20261211`. No Worker deployment occurred.
- The new read-only workflow is available on the default branch but remains undispatched. A fresh explicit owner approval is still required before its two production D1 read-only queries.

## Production read-only verification result

- timestamp_utc: 2026-12-31T03:52:47.475Z
- Owner manually dispatched the new workflow on 2026-12-31 at 03:51:54Z.
- Workflow run: `52896942002`, attempt 1, conclusion `success`; job `163762258297` completed successfully.
- The first production D1 request read the `d1_migrations` ledger and `sqlite_master`. It confirmed exactly one expected migration 0013 ledger row, the expected index name, and the exact reviewed partial-index SQL definition.
- The second production D1 request ran `EXPLAIN QUERY PLAN` for the bounded terminal-job query. The plan named `idx_rusty_runtime_terminal_jobs_updated`.
- The verifier emitted: `rusty-d1-terminal-index-readback-verified`, with `definitionMatches: true` and `queryPlanUsesIndex: true`.
- This confirms migration 0013 is recorded in production, the intended index exists with the expected definition, and the terminal-job query plan uses it.
- These were read-only production D1 checks only. No migration was applied, no Worker deployed, and no Moltbook public action occurred.
- The exact cause of the original post-apply verifier's exit 1 remains undetermined because its original response payload and individual jq assertion result were not logged. The production database state itself is now independently verified.
- PR #1611 remains draft/open/unmerged/undeployed. Do not rerun migration 0013.
