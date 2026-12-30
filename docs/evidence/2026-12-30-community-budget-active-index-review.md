# Active community budget index review

**Recorded:** 2026-12-30T05:32:57Z UTC  
**Schema candidate:** PR #1633, branch `fix/rusty-d1-research-list-indexes-20261230`  
**Worker candidate:** PR #1611. This migration is separate and must be applied through the guarded migration workflow only after fresh authorization.

## Source proof

- `validateCommunityActionReservation()` derives `amount: 1` and selects the daily limit from `COMMUNITY_ACTION_LIMITS`.
- `COMMUNITY_ACTION_LIMITS.follow` is 3 and `ordinary_comment` is 50.
- `rusty_community_action_reservations.amount` has a database CHECK requiring `amount = 1`.
- The only production insert path is `reserveCommunityAction()`; its single INSERT ... SELECT atomically admits a reservation only when the sum of `pending`, `uncertain` and `settled` amounts plus one is within the daily limit.
- Therefore, once released rows are excluded, active community reservation rows are bounded to at most 3 follow rows and 50 ordinary-comment rows per UTC day.

## Change

Migration 0013 adds `idx_rusty_community_active_day_bucket_status(day_utc,bucket,status)` with a partial predicate covering only `settled`, `pending` and `uncertain`. The Worker candidate changes the community budget snapshot and shared-comment snapshot predicates to the same active statuses. This removes released history from those aggregates while preserving all committed/uncertain amounts.

The existing admission INSERT already uses the active-status predicate, so the new partial index also covers its community-side daily aggregate checks. No public-action limits are changed.

## Validation

The Worker PR's in-memory SQLite fixture mirrors migration 0013 and adds EXPLAIN regressions for both aggregate query shapes, plus a released-versus-pending behavior test. These are offline tests only. Production EXPLAIN, table cardinality, index-build cost and available D1 headroom remain unverified.

## Remaining blocker

The shared AI/comment aggregate still expands `rusty_usage_reservations.chain_json` with `json_each` across same-day reservations. It needs its own independently enforced attempt ceiling or bounded candidate design. This migration does not clear that blocker or the account-wide Insights completeness gate.

## Safety

No production migration was applied, no live D1 query was run, and no Worker deployment, synthetic heartbeat, Workflow trigger or Moltbook action occurred.
