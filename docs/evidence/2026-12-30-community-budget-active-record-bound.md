# Community budget active-record scan bound

**Recorded:** 2026-12-30T05:31:09Z UTC  
**Candidate:** PR #1611, source review at `c95ae1668bcbdcb1ab317226b959a7ff90bc4c4d`  
**Decision:** Keep this query family as a release blocker until an active-only index and a hard candidate bound are available.

## Evidence read

- `src/research/d1-community-action-budget.js`: `getCommunityActionBudgetSnapshot()`, reservation admission and reconciliation.
- `src/domain/community-action-budget.js`: daily limits are 3 follows and 50 ordinary comments.
- `migrations/0002_community_action_budgets.sql`: index `idx_rusty_community_budget_day_bucket_status(day_utc,bucket,status)`.
- `migrations/0008_remaining_heartbeat_read_paths.sql`: partial index for pending/uncertain community reservations, used by stale recovery.

## Finding

The daily snapshot query filters only `day_utc` and groups all rows by bucket. It calculates settled, pending and uncertain totals, but released rows are still visited. The ordinary-comment shared-usage aggregate also expands `rusty_usage_reservations.chain_json` through `json_each` for every matching day row. The admission INSERT repeats both aggregate checks, so this work can occur more than once per reservation attempt.

The enforced daily limits constrain active reservation amounts (3 follows and 50 ordinary comments), but do not cap released historical rows. The current community index includes all statuses and is not an active-only partial index. The stale-recovery pending/uncertain partial index cannot support the settled-row snapshot aggregation.

## Required fix before release

1. Add a migration with an active-status partial index for `day_utc,bucket,status` covering `pending`, `uncertain` and `settled`.
2. Change snapshot predicates to those active statuses, so released rows are excluded.
3. Add an explicit `MAX+1` candidate sentinel and fail closed on overflow; do not truncate totals.
4. Prove with SQLite EXPLAIN that the aggregate uses the active partial index and add fixtures with a large released history plus a small active set.
5. Bound the `json_each(chain_json)` shared-usage scan independently; a parent-table index and result aggregate alone do not prove the JSON expansion is bounded.
6. Keep the migration separate from the Worker PR because the guarded release workflow rejects migration changes bundled with a Worker release.

## Safety

No code, migration, production database, Worker, scheduled workflow or public Moltbook activity was changed during this review.


## Source-level refinement and candidate fix — 2026-12-30T05:33:11Z UTC

A closer proof shows the active community set does have a hard maximum once released rows are excluded:

- `validateCommunityActionReservation()` sets `amount: 1` and derives the daily cap from `COMMUNITY_ACTION_LIMITS`.
- The table CHECK also enforces `amount = 1`.
- The only production insert path is the atomic `reserveCommunityAction()` INSERT ... SELECT, which admits only when the active `pending/uncertain/settled` sum plus one is within the daily cap.
- The limits are 3 follows and 50 ordinary comments per UTC day.

Therefore the active-only partial index plus explicit active-status predicates is a stronger and simpler bound than an arbitrary 2,001-row sentinel for this community table. It limits the daily aggregate to at most 53 active rows. This correction supersedes item 3 above for the community reservation table only.

Worker-candidate changes:
- `getCommunityActionBudgetSnapshot()` now filters to settled/pending/uncertain.
- `getSharedCommentReplyBudgetSnapshot()` now filters community rows to the same active statuses.
- The in-memory fixture mirrors migration 0013 and tests released-versus-pending values plus EXPLAIN use of the active-only index for both query shapes.

Schema change is in separate draft PR #1633, migration 0013. It is not applied to production. The separate shared AI/comment usage aggregation over `rusty_usage_reservations` + `json_each(chain_json)` remains unbounded and is still a release blocker.

No live D1 query, migration, Cloudflare action, Worker deployment, synthetic heartbeat, Workflow trigger or Moltbook action was performed.


## Follow-up: shared usage ledger now has a separate hard ceiling — 2026-12-30T05:36Z UTC

The previously open `rusty_usage_reservations` + `json_each(chain_json)` bound is addressed by the separate candidate-only daily counter recorded in `docs/evidence/2026-12-30-usage-reservation-daily-hard-cap.md`: at most 1,000 reservation rows per UTC day and at most three chain entries per row. The active community index migration remains a separate prerequisite. CI on the final Worker candidate is still required.
