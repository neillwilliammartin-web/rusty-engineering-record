# Production D1 migration 0011 runner correction

**Recorded:** 2026-12-30T04:19:00Z UTC

## Failure and impact

The first guarded migration-0011 workflow run, [52677771469](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677771469), failed during checkout of the exact reviewed migration commit. The workflow file contained literal backslashes before GitHub Actions expression markers, so checkout received an invalid refspec.

The failure occurred before the toolchain checkout, migration staging, or any Cloudflare API call. Migration 0011 was not applied and production D1 remains on the migration-0010 index definition.

## Correction

Remove the literal backslashes before all GitHub Actions `${{ ... }}` expressions in `.github/workflows/apply-reviewed-rusty-d1-0011.yml`. This restores the exact SHA checkout, actor guard, and secret interpolation. The workflow remains restricted to one exact migration file and the already-reviewed Rusty production D1 database.

The corrected workflow must pass checkout, toolchain install, SHA-256 verification, migration application, and post-apply schema verification before migration 0011 is considered complete.

## Regression protection

The follow-up PR also adds an offline Node test that verifies the actor guard, exact triggering-commit checkout, token secret interpolation, absence of escaped expression markers, and the SHA-256 match between the reviewed migration SQL and the workflow's pinned digest. This catches the exact failure before another production migration workflow can be merged.
