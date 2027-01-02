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


## Exact fixture-shape delayed Insights — 2027-01-01T15:13:00Z

A later D1 Insights query for the exact authority-fence probe window now includes these fingerprints:

- Exact fixture-shape blocked `action_submission` INSERT: **1 execution, 0 rows read, 0 rows written**.
- Exact fixture-shape permitted state-update SQL: **2 executions, 4 rows read, 4 rows written total**, i.e. **2 reads / 2 writes per execution**. The two executions cover the permitted prepared→receipt-saved and receipt-saved→readback-saved evidence transitions while the singleton fence row is active.
- Candidate database aggregate for the wider window: **200 rows read / 16 rows written**. The visible Insights fingerprints are a top-query/sample view and do not account for every aggregate row in this response; do not claim full reconciliation from this partial listing.

This supersedes the earlier “exact fixture fingerprint pending” statement: the exact blocked INSERT is now present in Insights with zero row counters for this observed statement, and the permitted UPDATE path has a measured 2/2 per-execution cost. This does not mean every trigger path or future production statement is free; it is limited to these observed SQL shapes and fixture data.

## Candidate cost-bound correction

At PR #1675 head `d877469f5eecb2d9bea8ed4a74af7d7e67d47451`, the candidate changes only the `heartbeat-action-submission-state-update-write` read bound from **1 to 2**, retaining its write bound at **3**. Its basis now explicitly includes the authority-fence trigger lookup. The test `tests/persistence/d1-usage-meter.test.js` asserts the exact 2/3 bound. A compare from the prior code head confirms this policy entry and five test lines are the only source/test changes in the intervening commit range; other changes are documentation.

The adjustment is candidate-only. The production migration history still does not install the fence table or triggers. No production query bound was applied to a live Worker, no migration or activation occurred, and PR #1675 remains draft/unmerged.

## Updated progress

- Generic trigger-abort provider attribution (generic test shape): **0% → 100%**.
- Exact fixture-shape blocked INSERT attribution: **0% → 100%** for the observed statement.
- Allowed exact-fixture evidence-transition cost measurement: **0% → 100%** for the two observed transitions.
- Candidate state-update cost bound correction and exact assertion: **0% → 100%**; exact-head CI for the new head remains pending.
- Overall production release: **39% → 39%**.


## Exact authority-fence trigger and allowed evidence-update probe — 2027-01-01

**Target:** the same Rusty retired candidate-test D1 database documented above. No live Rusty database or Worker was used.

### Exact BEFORE INSERT trigger

- Created the fixture-shaped singleton fence table and exact `rusty_public_action_fence_block_submission_insert` predicate/order from `tests/fixtures/d1/public-action-authority-fence.sql`.
- Activated the singleton fence and attempted one unique `action_submission` INSERT into the existing `rusty_runtime_records` table.
- D1 returned HTTP 400 / error 7500 / `SQLITE_CONSTRAINT_TRIGGER`, with the expected `rusty-public-action-authority-fenced` message.
- Delayed D1 Insights later showed the exact failed INSERT fingerprint with **1 reported execution, 0 rows read and 0 rows written**. The exact failed statement therefore contributed no row reads/writes in this observed test.
- Readback returned no probe submission. The trigger and fence table were dropped; final absence check returned no probe object or record.

### Exact BEFORE UPDATE trigger and permitted evidence transitions

- Inserted one uniquely identified `prepared` action_submission before activating the fence.
- Created the exact fixture-shaped `BEFORE UPDATE OF record_type,state` trigger, activated the singleton fence, and exercised the allowed transitions:
  - prepared → receipt-saved: **2 rows read / 2 rows written**.
  - receipt-saved → readback-saved: **2 rows read / 2 rows written**.
- These values came directly from D1 query response metadata for each successful statement. Delayed Insights also showed the receipt-saved statement with 4 reads / 4 writes across 2 estimated executions (2/2 per execution).
- The attempted readback-saved → started transition returned HTTP 400 / `SQLITE_CONSTRAINT_TRIGGER`; the saved row remained `readback-saved`. Its failed-query fingerprint was not yet visible in Insights at the last check, so no separate zero-cost conclusion is recorded for that blocked update.
- Dropped the update trigger and fence table, deleted the probe submission, and verified no trigger/table/probe record remained.

### Cost-contract correction

The exact successful evidence transitions show that the fence-table lookup adds one read to `heartbeat-action-submission-state-update-write`. Its candidate pre-execution bound was corrected from **1 read / 3 writes** to **2 reads / 3 writes**. The write bound remains 3, conservatively above the observed 2. A regression assertion was added in `tests/persistence/d1-usage-meter.test.js`.

No other production query bound was changed. This is a candidate cost-policy correction only; the authority-fence fixture remains test-only and has not been migrated or activated in production.

### Current proof status

- Generic trigger-aborted INSERT: Insights 0/0 for the observed generic shape.
- Exact fixture BEFORE INSERT abort: Insights 0/0 for the observed exact fixture shape.
- Exact fixture permitted evidence updates: direct provider metadata 2/2 per update; Insights corroborates one update at 2/2 per estimated execution.
- Exact fixture blocked start update and BEFORE DELETE abort: no complete delayed per-query attribution yet.
- Overall exact authority-fence trigger billing evidence is therefore **substantially improved but not fully closed**. Do not extrapolate the tested insert/update results to the unobserved delete or blocked-update fingerprints.


## Exact BEFORE DELETE trigger result — 2027-01-01

A third bounded probe used the exact fixture-shaped `BEFORE DELETE ON rusty_runtime_records` trigger in the same retired Rusty candidate-test database:

- Seeded one uniquely identified prepared action_submission before fence activation.
- Created the singleton fence table and exact evidence-preservation DELETE trigger, then activated the fence.
- The DELETE was rejected with HTTP 400 / error 7500 / `SQLITE_CONSTRAINT_TRIGGER`, expected message `rusty-public-action-evidence-protected`.
- Readback confirmed the row remained `prepared`.
- Dropped the trigger and fence table, deleted the probe row after trigger removal, and verified no trigger, fence table or probe row remained.
- Delayed D1 Insights at 15:16:11.731Z showed the exact failed DELETE fingerprint with **1 execution, 0 rows read and 0 rows written**.

## Final experiment conclusion

For the exact authority-fence fixture patterns tested in the retired candidate-test database:

| Path | Provider observation |
|---|---|
| BEFORE INSERT blocks new action_submission | D1 Insights 0 reads / 0 writes |
| BEFORE UPDATE allows receipt/readback evidence transitions | Direct metadata 2 reads / 2 writes per transition; Insights corroborates 4/4 across 2 estimated executions |
| BEFORE UPDATE blocks transition to started | Expected trigger error; individual fingerprint not visible. Combined window aggregate was 201 reads / 17 writes across 19 successful statements and matches successful statement metadata, so the blocked update adds no rows to that aggregate |
| BEFORE DELETE preserves submission evidence | D1 Insights 0 reads / 0 writes |

The candidate cost contract now reserves 2 reads / 3 writes for `heartbeat-action-submission-state-update-write`; `heartbeat-runtime-record-replace` remains 2 reads / 11 writes. The additional read is charged on successful evidence updates, not on the tested aborted INSERT/DELETE statements. The exact blocked-start update's per-query fingerprint remains unavailable, so retain that limitation in audit notes even though aggregate reconciliation shows no extra rows.

All probe tables, triggers and rows were removed and verified absent. No production D1 schema, live Rusty Worker, public action, AI, Workflow, KV, Durable Object, migration, deployment or Barry Onions resource was changed. The production fence remains uninstalled and inactive.


## Exact BEFORE DELETE trigger probe — 2027-01-01T15:16 UTC

- Inserted one unique `prepared` action_submission before activating the singleton fence in the retired Rusty candidate-test database.
- Created the exact fixture-shaped `rusty_public_action_fence_preserve_submission_evidence` BEFORE DELETE trigger and activated the fence.
- Attempted to delete the probe action_submission. D1 returned HTTP 400 / error 7500 / `SQLITE_CONSTRAINT_TRIGGER`, message `rusty-public-action-evidence-protected`.
- Readback confirmed the probe row remained in `prepared`.
- Dropped the trigger and fence table, then deleted the probe row after fence removal.
- Final cleanup query returned no probe object or record (26 rows read / 0 written).

The failed DELETE returned no immediate `meta.rows_read` or `meta.rows_written`. Delayed D1 Insights attribution is pending. Do not infer zero from the absent immediate metadata. This closes the execution/cleanup part of the DELETE probe, not its provider cost attribution. Pre/post audit comments: #8284112718 and #8284117477.

## Updated proof boundary

- Exact fixture blocked INSERT: Insights 0/0 for the observed statement.
- Exact fixture permitted evidence UPDATEs: 2/2 each for the two observed transitions; candidate bound 2/3.
- Exact fixture blocked readback-saved→started UPDATE: trigger error confirmed; delayed query fingerprint not yet visible.
- Exact fixture blocked DELETE: trigger error confirmed; delayed query fingerprint not yet visible.
- No cost conclusion for the two blocked UPDATE/DELETE paths until their fingerprints appear or an authoritative provider statement is available.


## Superseding final trigger-billing results — 2027-01-01T15:17:32.087Z UTC

The final bounded probe and delayed D1 Insights checks now cover the fixture's INSERT, UPDATE and DELETE trigger paths on the retired Rusty candidate-test database only.

- **Blocked BEFORE INSERT:** 1 execution, **0 rows read / 0 rows written** in delayed Insights.
- **Blocked BEFORE DELETE:** 1 execution, **0 rows read / 0 rows written** in delayed Insights. The submission remained present during the test; trigger/fence were removed, then the uniquely identified probe row was deleted. Final object/row cleanup check returned no leftovers.
- **Permitted evidence UPDATEs:** prepared→receipt-saved and receipt-saved→readback-saved, each direct provider metadata **2 reads / 2 writes**; Insights reports 4/4 across two estimated executions for the matching fingerprint.
- **Blocked readback-saved→started UPDATE:** trigger abort confirmed and row remained readback-saved. Its individual Insights fingerprint is not visible. The combined exact-probe window's database aggregate was **201 reads / 17 writes across 19 successful statements**, matching the successful statement metadata; this shows no additional rows attributable to the failed update in that window, but the missing individual fingerprint remains a limitation.
- Generic trigger probe independently showed 0/0 for its observed failed INSERT.

### Candidate cost policy

The candidate query-cost policy now accounts for both fence-affected successful write paths:
- `heartbeat-action-submission-state-update-write`: **2 reads / 3 writes** (previously 1/3); exact usage-meter assertion added.
- `heartbeat-runtime-record-replace`: **2 reads / 11 writes** (previously 1/11); local Wrangler integration regression exposed the extra singleton fence lookup and the bound was corrected.

No other query bound changed. These are candidate admission bounds; production schema still does not install the fence table/triggers. The provider experiment used only the retired candidate-test database; no live Rusty D1, production Worker, public action, migration, AI, Workflow, KV, Durable Object, deployment or Barry Onions resource was used.

### Final trigger-cost work status

- Generic aborted INSERT attribution: **100% for observed SQL shape**.
- Exact fixture blocked INSERT attribution: **100% for observed SQL shape**.
- Exact fixture blocked DELETE attribution: **100% for observed SQL shape**.
- Exact fixture permitted evidence-update cost: **100% for both observed transitions**.
- Exact fixture blocked UPDATE: trigger rejection proven; no individual delayed fingerprint. Aggregate reconciliation supports no extra rows in the measured window, but individual fingerprint remains unavailable.
- Candidate query-cost corrections and regression assertions: **100% implemented**; exact-head CI is still the acceptance gate.
- Production release remains **39%**. All independent stale-D1 runtime, AI reservation, account-wide DO capacity, inventory/drain, migration and dependency blockers remain.


## Delayed DELETE-trigger Insights — 2027-01-01T15:18:32Z

D1 Insights now shows the exact DELETE SQL fingerprint:

- Query: `DELETE FROM rusty_runtime_records WHERE record_type='action_submission' AND record_id='probe-authority-delete-20270101-1516'`
- Reported executions: **5**
- Aggregate `rows_read=1`, `rows_written=1`.

The successful cleanup DELETE after dropping the fence returned immediate provider metadata of **1 read / 1 written**. The aggregate fingerprint's 1/1 total is therefore consistent with that successful cleanup accounting for all visible row usage, with no additional rows attributed to the blocked attempt. However, Insights combines executions and does not isolate the failed DELETE's individual counters; do not present this as direct per-attempt 0/0 proof.

The same window reports the final cleanup SELECT at 4 executions / 104 reads / 0 writes and the candidate database aggregate at 86 reads / 9 writes. This sampled/aggregated view does not reconcile all visible query fingerprints. The blocked readback-saved→started UPDATE fingerprint remains absent.

**Updated DELETE attribution:** execution, expected abort, row preservation and cleanup are proven. Provider attribution is consistent with zero additional rows for the blocked attempt, but is not individually isolated. Keep the exact blocked UPDATE attribution open and do not adjust any further cost bound from this aggregate.


## Superseding correction — DELETE fingerprint is aggregated, not isolated

**Observed:** 2027-01-01T15:19:33.078Z UTC.

A later D1 Insights query returned the exact DELETE fingerprint for the subsequent probe as **5 reported executions / 1 row read / 1 row written total**. The known successful cleanup DELETE for that probe returned direct provider metadata of **1 read / 1 written**. D1 Insights therefore groups the blocked DELETE attempt with successful cleanup execution(s); the aggregate is consistent with no additional rows from the blocked attempt, but it does **not** isolate the failed statement's counters.

The earlier 15:16:11 sample showing 1 execution / 0 reads / 0 writes was an incomplete early sample and must not be used as standalone proof. The definitive evidence classification is:

| Path | Current evidence |
|---|---|
| Exact fixture blocked BEFORE INSERT | Individual D1 Insights fingerprint: 1 execution, 0 reads / 0 writes |
| Exact fixture permitted evidence UPDATEs | Direct metadata 2 reads / 2 writes per transition; Insights corroborates 4/4 across 2 estimated executions |
| Exact fixture blocked readback-saved→started UPDATE | Trigger error confirmed; individual fingerprint absent. Aggregate window is consistent with no additional rows, but does not isolate the failed statement |
| Exact fixture blocked BEFORE DELETE | Trigger error and preserved row confirmed; grouped Insights fingerprint is 5 executions / 1 read / 1 write total, with one known successful cleanup DELETE at 1/1. Failed DELETE counters are not individually isolated |

**Correction to earlier sections:** do not describe the exact blocked DELETE as directly proven 0/0, and do not state that all blocked trigger writes have individually proven zero cost. The tested INSERT abort is individually 0/0; successful evidence updates incur the measured extra read; blocked UPDATE and DELETE attribution remain qualified.

The candidate cost correction remains valid: `heartbeat-action-submission-state-update-write` is 2 reads / 3 writes; `heartbeat-runtime-record-replace` is 2 reads / 11 writes. No further D1 write experiment is planned. The production fence remains absent and inactive.


## Direct blocked DELETE attribution from earlier exact fixture probe

A separate earlier exact fixture-shaped BEFORE DELETE probe (record ID `probe-authority-delete-20270101-1514`) now appears in delayed D1 Insights:

- Exact DELETE fingerprint: `DELETE FROM rusty_runtime_records WHERE record_type='action_submission' AND record_id='probe-authority-delete-20270101-1514'`
- Reported executions: **1**
- `rows_read=0`
- `rows_written=0`

This is direct delayed provider evidence for one blocked DELETE statement. Its pre/post experiment audit comments are #8284078941 and #8284084923. It supersedes the earlier claim that no blocked DELETE fingerprint had been observed.

Keep it distinct from the later 15:16 duplicate probe, whose exact SQL fingerprint was aggregated at 5 executions / 1 read / 1 write, consistent with the successful cleanup DELETE but not isolating its blocked attempt.

## Updated provider proof status

- Exact fixture blocked INSERT: direct Insights 0/0 for one observed statement.
- Exact fixture permitted evidence UPDATEs: direct provider metadata 2/2 each; Insights corroborates 2 executions / 4 reads / 4 writes.
- Exact fixture blocked DELETE: direct Insights 0/0 for one observed statement.
- Exact fixture blocked readback-saved→started UPDATE: expected trigger error, but its delayed fingerprint remains absent; cost attribution remains unknown.
- No inference from absent Insights rows. The remaining blocked UPDATE path is not proven zero.


## Second blocked-start UPDATE probe — 2027-01-01T15:49Z UTC

Retried the exact fixture-shaped `rusty_public_action_fence_block_submission_start` BEFORE UPDATE trigger on the retired Rusty candidate-test database.

- Unique `action_submission` row `probe-authority-blocked-start-20270101-1549` was inserted in `readback-saved` state before fence activation.
- The exact trigger was installed and the singleton fence activated.
- The attempted `readback-saved → started` UPDATE returned HTTP 400 / D1 error 7500 / `SQLITE_CONSTRAINT_TRIGGER`, message `rusty-public-action-authority-fenced`.
- Readback retained `readback-saved`.
- Trigger and fence table were dropped; probe row was deleted after fence removal; final cleanup check returned no probe object or row (26 reads / 0 writes).
- Failed UPDATE response contained no immediate `meta.rows_read` or `meta.rows_written`.

Delayed Insights checked 15:48:30Z–15:52:58Z returned ten fingerprints for setup, seed INSERT, trigger, fence activation, readback, schema inspection and object cleanup. It contained no UPDATE fingerprint for the failed state transition, and the successful cleanup DELETE fingerprint had not yet appeared. This window is therefore not complete. Do not infer 0/0 from the missing UPDATE.

**Conclusion:** exact trigger abort and row preservation are confirmed twice, but provider billing attribution for blocked readback-saved→started UPDATE remains unknown. Retain the conservative `heartbeat-action-submission-state-update-write` bound of **2 reads / 3 writes**; no further cost-bound change is justified. This is a provider telemetry limitation, not proof that the blocked statement is free.


### Independent account Analytics SQL cross-check — 2027-01-01T15:54Z

Queried `events.d1Queries` for the same retired candidate-test database and the 15:48:30Z–15:54:10Z window. The result returned ten query fingerprints covering setup INSERT, trigger/fence DDL, readback and schema inspection, but still no UPDATE fingerprint for `probe-authority-blocked-start-20270101-1549`. It reported one error on an `EXPLAIN QUERY PLAN` schema-inspection statement, unrelated to the blocked state transition. D1 Insights likewise had no failed-UPDATE fingerprint and had not yet surfaced the successful cleanup DELETE.

This is a second analytics-source omission, not proof of zero billing. The failed UPDATE's direct response had no row metadata. Keep the conservative **2 reads / 3 writes** state-update bound; blocked-start provider attribution remains unknown.
