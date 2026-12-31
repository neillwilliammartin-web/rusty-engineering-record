# Stale action-intent recovery — latest-per-owner cost bound

**Audit and implementation:** 2026-12-30T22:04:53.666Z UTC  
**PR:** #1611  
**Base head reviewed:** `29584d3db44e77c73c150ba0fcbd90ac07cb1151`

## Before the change

The stale-recovery owner query limited the final result to 2,001 rows, but it joined each of up to 2,000 terminal jobs to every matching action-intent row before that limit. The repository permits up to 1,000 sequential attempts per job, and each retry is admitted only after the previous attempt is confirmed not-visible and retryable. A single unresolved/uncertain attempt prevents another attempt from being saved. Therefore, for valid repository state, only the latest intent per owner can be unresolved.

The old join could nevertheless expand historical retry rows unnecessarily. At the theoretical limits it could fan out to roughly two million intent rows before the final result cap. The final LIMIT was not a proof of bounded source work.

## Change

- Replaced the all-history joins with one correlated latest-intent lookup per owner.
- The lookup uses `idx_rusty_runtime_action_parent_created` and reverse index order on `created_at,record_id`, with `LIMIT 1`.
- Applied the same latest-intent rule to recent queued/deferred owners, terminal uncertain owners and the final action-row expansion.
- Preserved the 2,000-owner source windows, 2,001 overflow sentinels, exact uncertain-outcome check, GET-only recovery and fail-closed lease protection.
- Kept the existing retry invariant: a later intent can be created only after the previous outcome is confirmed not-visible and retryable. An uncertain latest intent remains held and cannot be resubmitted.
- Replaced the impossible 2,001-uncertain-intents-per-owner fixture with a maximum-valid 1,000-attempt history. The regression asserts that recovery returns only the latest uncertain intent and that the indexed latest-row lookup is used.

## Validation

- Offline regression added; exact-head CI is pending until the commit is pushed.
- No live D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
- No automatic rollback; repair-forward only. Barry Onions remains untouched.


## First validation result — 2026-12-30T22:07:57.473Z UTC

- Exact-head full offline suite initially reported 2,783/2,784 passing. The new maximum-valid 1,000-attempt latest-intent regression passed.
- One pre-existing query-plan test failed because it asserted the old `idx_rusty_runtime_parent` and `idx_rusty_runtime_type_created_id` lookup shapes. The source now intentionally uses `idx_rusty_runtime_action_parent_created` for latest-per-owner access.
- Updated the test fixture to include both a running and held owner and changed the assertions to the new parent/created index plan. Source code remains unchanged in this correction.
- Re-run full source CI and all required workflows on the corrected exact head before treating the change as accepted.


## Final exact-head validation — 2026-12-30T22:42:38.752Z UTC

- At candidate head `fd2ff69c43da4639f93a4501fdc7cceae842fac5`, the full offline suite passed: 2,788 tests, zero failures. All six required workflows completed successfully.
- The latest-intent-per-owner regression and its indexed query-plan assertions are included in the passing suite. The production job-history count remains 1,330/5,000 from the single authorised read-only query.
- No production submission or recovery action was performed; no automatic rollback was introduced.
