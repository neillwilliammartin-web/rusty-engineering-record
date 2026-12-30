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

## Follow-up: shared usage sentinel added to community writer — 2026-12-30T05:43:47Z UTC

A later source review found the heartbeat repository's daily usage sentinel did not protect the separate community reservation writer. Added `assertDailyUsageReservationWindow()` in `src/research/d1-community-action-budget.js`, using the day-leading usage index and `LIMIT 1001` before ordinary-comment admission can expand `chain_json`. The successful check is cached per repository/day; the shared monotonic 1,000-row counter prevents additional writes from exceeding that ceiling.

Added an SQLite test with 1,001 released usage rows. It verifies the sentinel throws before the community INSERT and before any shared JSON aggregate can run. Commits: `6b0a41e866c3ffbe12e64975639f3fb50c93a0d2` and `f637516b608002a63fa130abef08aa4535f13310`.

The active-only community index migration remains a separate prerequisite for its query-plan optimisation; the current active-row amount bound is still 3 follows + 50 comments. The universal SQL pre-execution cost guard remains a separate release blocker. Exact-head tests are pending.

## Follow-up: existing composite index is sufficient without migration 0013 — 2026-12-30T05:52:53Z UTC

The Worker snapshot query now splits follow and ordinary-comment buckets into separate branches and constrains `day_utc`, `bucket` and active `status` together. This lets the already-applied `idx_rusty_community_budget_day_bucket_status` seek directly to active rows; the 10,000 released-row fixture verifies released history is not scanned.

The offline plan fixture also mirrors optional migration 0013, then drops that partial index and re-runs EXPLAIN for both the reservation INSERT and snapshot SELECT. New assertions require both paths to use the existing composite index and both snapshot branches to seek on all three keys. This directly verifies migration 0013 is not a prerequisite for this Worker query. The partial index may remain a separate optional optimisation, but it is not required for correctness or the bounded active-row scan.

Test-only commit: `03d309399f17b9e9637cdb85126dfcc5b744f56b`. Exact-head source CI and offline CPU validation are required before treating the finding as closed.


## Final correction — 2026-12-30T05:55:12Z UTC

This supersedes the earlier statements in this document that required an active-only partial index or treated migration 0013 as a release prerequisite. The Worker now splits follow and ordinary-comment snapshots into separate branches with exact `day_utc`, `bucket` and active `status` predicates. Offline EXPLAIN confirms the already-applied `idx_rusty_community_budget_day_bucket_status` is used for both branches and the ordinary-comment reservation INSERT, including after the optional partial index is dropped. A 10,000-released-row fixture confirms released history is not scanned. Migration 0013 has been removed from draft PR #1633; that PR now contains only the separate research/learning ordering migration 0012. No community migration is required for this Worker candidate.


## Full-suite regression correction — 2026-12-30T06:00:27Z UTC

The first full offline suite after removing the optional partial-index dependency passed 2,685/2,686 tests. The only failure was the new EXPLAIN assertion counting exact `USING INDEX` text; the preceding assertion already confirmed the existing composite index name was present, but the count regex did not allow SQLite's `USING COVERING INDEX` wording. Updated the assertion to allow the optional `COVERING` keyword. No production SQL change was made for this test-only correction. Exact-head full-suite rerun is required.


## Six-branch index proof and bind correction — 2026-12-30T06:04:21Z UTC

The snapshot is now six exact equality branches (three active statuses for each of two buckets); the shared-comment snapshot and ordinary-comment admission use three exact status branches. The ordinary-comment admission INSERT now binds 20 values for its 20 placeholders, including the usage-ledger day plus all three community-status days. The full-suite run on the preceding commit showed the correct six and three composite-index seeks in SQLite EXPLAIN; both assertions failed only because the test regex double-escaped the SQL parentheses and question marks. Corrected those regex escapes in test-only commit `62b2b883c1dec8f885338b681bcc7acd60123285`. Exact-head full-suite rerun pending.

## Explicit candidate overflow sentinel added — 2026-12-30T12:37:50Z UTC

The existing active-status/day/bucket composite index and atomic daily caps prove a maximum of three follow reservations and 50 ordinary-comment reservations. The snapshot now also makes that proof executable at read time: separate index-compatible CTEs read at most four follow candidates and 51 ordinary-comment candidates, then fail closed if the sentinel row exceeds the corresponding cap. Released rows remain excluded. Regression coverage seeds 51 active ordinary-comment rows and verifies `community-action-ordinary_comment-history-overflow` plus the 4/51 limits. This is a defensive MAX+1 check; no migration is required and no live D1 operation occurred.

## Reservation-admission aggregate guard — 2026-12-30T12:40:34Z UTC

The earlier MAX+1 snapshot check did not by itself protect the ordinary-comment admission INSERT's aggregate subqueries on the first legacy read or every bucket. Added `assertCommunityReservationWindow(dayUtc,bucket)` before any new community reservation: it uses the existing composite index, reads at most `dailyLimit + 1` active rows (4 follows / 51 comments), and fails closed on overflow. The successful check is cached only within the repository instance; subsequent inserts remain protected by the atomic conditional daily-limit predicate, so concurrent writers cannot grow the active set beyond 3/50. For ordinary comments, `assertDailyUsageReservationWindow` also proves at most 1,000 usage rows before the `json_each(chain_json)` aggregate; each chain is independently limited to three entries. Added regression coverage for legacy overflow before admission, including proof that the aggregate INSERT is not reached. No live D1 operation or migration occurred.

## JSON expansion bound added — 2026-12-30T12:45:12Z UTC

A deeper check found that the 1,001-row sentinel bounded the number of daily usage reservation records, but the guard selected only each row ID. Because the shared budget SQL expands `chain_json` with SQLite `json_each`, a legacy or malformed row with an arbitrarily long JSON array could still multiply candidate work beyond the assumed three entries per reservation.

Candidate-only fix:
- Both the heartbeat repository and community-action budget repository now fetch `id, chain_json` in the existing indexed MAX+1 daily window.
- Before caching the verified day or allowing any same-day JSON aggregate, each row must contain a valid JSON array of no more than three non-empty string entries.
- Malformed JSON fails with `usage-reservation-chain-invalid`; invalid shape or depth greater than three fails with `usage-reservation-chain-depth-exceeded`.
- Added regressions in both repositories proving a four-entry legacy chain is rejected before the shared aggregate runs. The existing 1,001-row overflow sentinel remains in place.

This bounds JSON expansion to at most 3,000 elements per day after the 1,000-row sentinel, assuming the existing index and monotonic daily counter invariants hold. It does not solve the separate universal pre-execution SQL cost guard: non-ledger SQL paths and query scan costs still require a complete audit and enforcement policy. Await exact-head CI. No live D1 or Cloudflare calls, migrations, deployment, heartbeat, or public action were performed.

## Community repository validates shared usage-chain bounds too — 2026-12-30T12:49:31Z UTC

The community-budget repository owns its own pre-admission shared-comment aggregate, separate from the heartbeat repository's usage snapshots. Its MAX+1 same-day preflight now validates the same constraints before that aggregate: no more than 1,000 usage rows, no chain JSON prefix above 512 characters, valid JSON arrays, and no chain deeper than three entries. The preflight returns only a 513-character prefix per row and fails closed before the conditional community INSERT. Regression coverage checks both four-entry and 600-character legacy chains. No live D1 call or migration occurred; exact-head CI is pending.
