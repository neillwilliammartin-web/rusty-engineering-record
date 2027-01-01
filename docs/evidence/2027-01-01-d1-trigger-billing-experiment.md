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


## Delayed Insights result — first generic probe

**Observed:** 2027-01-01T15:10:14.967Z UTC.

The D1 Insights query fingerprint for the generic probe's trigger-aborted INSERT is now present:

- Query: `INSERT INTO rusty_trigger_billing_probe_20270101 (id,marker) VALUES (1,'must-abort')`
- Executions reported: 2
- `rows_read=0`
- `rows_written=0`

The candidate-test database aggregate for the query window is 200 rows read / 8 rows written. It reconciles exactly to the sum of the successful statement fingerprints; the failed INSERT adds no rows to that aggregate. This is provider-side evidence that the generic test trigger's aborted INSERT was counted as zero rows read and zero rows written in D1 Insights for these observed executions.

**Scope limitation:** this result applies to the generic probe trigger shape only. It does not establish the billing attribution of the exact production authority-fence fixture trigger tested separately below. Do not extrapolate the first probe to the exact fixture trigger.

## Exact authority-fence fixture-shape probe

A second, separately audited probe used the exact singleton fence table and `BEFORE INSERT ON rusty_runtime_records` predicate/order from `tests/fixtures/d1/public-action-authority-fence.sql`. It attempted one uniquely identified `action_submission` insert; D1 rejected it with HTTP 400 / `SQLITE_CONSTRAINT_TRIGGER` and the expected `rusty-public-action-authority-fenced` message. Readback found no matching row. The trigger and fence table were dropped and the final cleanup check found no probe fence object or submission.

The immediate query response again had no usage metadata. Its exact INSERT fingerprint has not yet appeared in the delayed Insights result as of 15:10:14. Its provider billing attribution therefore remains pending. See PR #1675 pre/post exact-probe audit comments #8283983133 and #8283990569.

## Updated decision

- First generic probe: delayed Insights now provides 0 rows read / 0 rows written for the aborted statement (2 executions), with database aggregate reconciliation.
- Exact authority-fence fixture-shape probe: delayed Insights fingerprint still pending; no billing conclusion.
- Production query bounds remain unchanged until the exact fixture result is available and reconciled.
- No production Worker or live Rusty D1 operation occurred; no merge/deployment.
- Production release remains 39%.

**Progress (before → after):** generic trigger-abort provider attribution 0% → 100% for the tested generic shape; exact authority-fence trigger provider attribution 0% → 0% pending; production release 39% → 39%.
