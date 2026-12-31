# Community-bound regression repair

**Recorded:** 2026-12-30T12:50:51Z UTC  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Source commit reviewed:** `90edf6ee5e710312502c8702a8e01c1731750c6f`

## Evidence reviewed before the repair

Read the current candidate versions of:
- `src/persistence/d1-heartbeat-repository.js`
- `src/research/d1-community-action-budget.js`
- `tests/persistence/d1-heartbeat-repository.test.js`
- `tests/research/d1-community-action-budget.test.js`

The source already fails closed when the daily usage-reservation history exceeds its 1,000-row candidate ceiling plus sentinel. It also uses status-specific seeks through the existing community index for active reservation buckets. The tests had drifted from these implemented behaviours.

## Regression evidence

Source CI run `52753265912` on `90edf6ee5e710312502c8702a8e01c1731750c6f` failed three assertions:
1. The over-cap daily usage-history test expected a returned denial object, while the repository correctly throws `daily-usage-reservation-history-overflow` before the reservation aggregate/write.
2. Two community query-plan tests expected index seeks without the status predicate. SQLite's actual plan uses the existing composite index with day, bucket and status equality predicates.

No production database or public action was involved.

## Repair

- Changed the daily overflow regression to assert the fail-closed rejection.
- Corrected the community query-plan assertions to require the exact day/bucket/status composite-index seeks.
- Kept the source query and production behaviour unchanged; this repair is test-only.

Commits:
- `42dad9c2e9a07bfa810c77c54a5e3ee52f152d59`
- `94bfc781323c93c9b06e99929ea9f9626a0118e6`

## Post-repair validation

New exact-head CI was queued for `94bfc781323c93c9b06e99929ea9f9626a0118e6`:
- Source CI run `52753655092`
- Independent Cron watchdog run `52753655083`
- First-pass writing regression run `52753655085`
- Offline CPU profile run `52753655191`
- Fast PR feedback run `52753655185`

These were queued/pending at the time of this record. No pass is claimed until results complete.

## Safety and remaining release gates

No live Cloudflare API call, D1 migration, Worker deployment, manual heartbeat, Workflow dispatch, synthetic interaction, challenge replay or public Moltbook action was performed.

This test repair does not close the universal SQL pre-execution guard, full shared/community aggregate bound proof, account-wide usage completeness, or production CPU evidence gates. PR #1611 remains draft and must not be merged or deployed while any release gate remains open.
