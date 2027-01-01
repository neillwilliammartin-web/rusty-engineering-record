# D1 trigger-abort billing experiment

**Date:** 2027-01-01  
**Experiment window:** approximately 15:06–15:07 UTC  
**Authorisation:** User explicitly authorised a production experiment if it helps obtain missing deployment evidence.  
**Purpose:** Determine whether D1 exposes row-usage metadata for a write aborted by a BEFORE trigger that performs a lookup.

## Safety and target selection

The experiment used Rusty's retired candidate-test database:

- Database: `rustybollocks-live-candidate-test`
- Database ID: `a36759d9-e4ec-4fd2-b564-a40ee51e6dcb`
- Bound Worker: `rustybollocks-ai-agent-candidate-test`
- Worker tag: `retired-not-live`
- `RUSTY_PUBLIC_ACTIONS_ENABLED=false`
- Candidate Worker has a dummy Moltbook API key, not a production credential.
- The live Rusty Worker uses a different D1 database: `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`).

No live Rusty database, live Worker, Workflow, Moltbook endpoint, public action, AI inference, KV, Durable Object, migration, deployment, or Barry Onions resource was used.

## Procedure

1. Confirmed the target database schema and checked that the uniquely named probe objects did not already exist.
2. Created two uniquely named probe tables:
   - `rusty_trigger_billing_probe_20270101`
   - `rusty_trigger_billing_lookup_20270101`
3. Inserted one lookup row: `(id=1, enabled=1)`.
4. Created a `BEFORE INSERT` trigger on the parent table. It performs an `EXISTS` lookup by the lookup table's primary key and raises `ABORT` when the incoming ID matches the seeded row.
5. Attempted the matching insert (expected abort).
6. Attempted a non-matching control insert (expected success).
7. Read back the parent row count.
8. Dropped the trigger and both tables, then queried `sqlite_master` to confirm no probe objects remained.

## Provider results

| Operation | Outcome | rows_read | rows_written |
|---|---|---:|---:|
| Create parent table | Success | 1 | 2 |
| Create lookup table | Success | 1 | 2 |
| Seed lookup row | Success | 1 | 1 |
| Create BEFORE trigger | Success | 0 | 1 |
| Matching INSERT | HTTP 400, error 7500, `SQLITE_CONSTRAINT_TRIGGER` | **Not returned** | **Not returned** |
| Non-matching control INSERT | Success | 2 | 1 |
| Verify parent count | One row (control only) | 1 | 0 |
| Drop trigger | Success | 29 | 0 |
| Drop parent table | Success | 57 | 1 |
| Drop lookup table | Success | 28 | 0 |
| Final `sqlite_master` check | Success; zero probe objects | 27 | 0 |

The failed trigger statement returned no D1 `meta` object. The D1 query API therefore did not provide per-query `rows_read`/`rows_written` for the aborted statement. The successful control's two reads cannot be attributed solely to the trigger subquery because the API reports only the aggregate statement metadata.

## D1 Insights follow-up

The first account-level D1 Insights query was made at approximately 15:07:11Z, covering 15:06:00Z to 15:07:11Z for the candidate-test database. It returned three earlier SELECT fingerprints, no probe statements, and no database aggregate row.

This is **not** evidence that the aborted statement cost zero. The check was made immediately after the experiment and is too early to rule out normal Insights ingestion delay. Recheck the same database and a wider exact UTC window after the documented few-minute delay. If the failed statement remains absent, that still does not establish zero billing unless aggregate rows-read/rows-written deltas can be reconciled against a reliable pre-experiment baseline.

## Decision and release impact

- Do not change the production D1 query-cost bounds based on this experiment.
- Trigger-abort provider billing attribution remains **unproven**.
- The experiment execution and cleanup are complete; delayed Insights reconciliation is pending.
- Production release remains **39%** and blocked by the existing stale-D1 runtime, AI reservation, account-wide Durable Object headroom, exhaustive action inventory/drain, and other release gates.
- No merge or deployment was performed.

## Audit trail

- Pre-experiment authorisation/safety record: PR #1675 comment 8283905791.
- After-experiment result and limitation: PR #1675 comment 8283938408.
- Pre-documentation review: PR #1675 comment 8283941006.
