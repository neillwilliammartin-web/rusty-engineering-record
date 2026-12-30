# Discussion checkpoint delete admission — post-change record

**Recorded:** 2026-12-30T15:15:26.925Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Pre-change head:** `e0ad35bff87909de0384268542a837db133d8636`  
**Source/test commit:** `54b8bcef91e9a6085d44ac882dc60c3889b73e1c`

## Change delivered

The standalone `deleteDiscussionDiscoveryCheckpoints` path now uses the existing closed catalogue entries for both DELETE operations:

- `research-finalization-source-cleanup` — exact prefix-range DELETE.
- `research-finalization-plan-cleanup` — exact kind-and-ID DELETE.

The bounded candidate-window read remains first, and the original deletion order is preserved. No SQL shape, bound values, candidate ceiling, or integration semantics were broadened.

## Regression coverage

Added test: `standalone discussion checkpoint cleanup uses admitted statements in fixed order`.

It verifies the provider sees the bounded candidate read followed by the two exact admitted DELETE statements in order, and that invalid cleanup binding combinations are rejected without additional provider prepares. Existing SQLite integration and overflow/sentinel coverage remain in place.

Source blob: `b7179b9b02f5f8fa46ac1bf2183d38137c17c255`  
Test blob: `0b61ec9ec6f764085ddfda430678d8c8f2982ac2`

## Exact-commit workflow evidence

All five workflows completed successfully for source/test commit `54b8bcef91e9a6085d44ac882dc60c3889b73e1c`:

- Source CI — [52777359346](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52777359346), success. Full offline test suite, production build dry-run, reproducibility check, deployable-asset hash/archive check, upload dry-run and isolated build checks all succeeded. The no-lockfile explanation step was skipped as expected.
- First-pass writing regression — [52777359396](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52777359396), success.
- Independent Cron watchdog — [52777359357](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52777359357), success.
- Fast PR feedback — [52777359302](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52777359302), success.
- Offline CPU profile — [52777359353](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52777359353), success; diagnostic only and not production CPU acceptance evidence.

## Safety and remaining release status

This was source-only work on draft PR #1611. No live Cloudflare call, production D1 query/write/migration, Worker deployment, synthetic heartbeat, challenge replay, or public Moltbook action was performed.

PR #1611 remains draft, open, unmerged and undeployed. This change does not satisfy the universal pre-execution D1 admission release blocker; the remaining generic research repository operations still need separate narrow migrations and evidence. Other previously recorded release blockers remain unchanged.
