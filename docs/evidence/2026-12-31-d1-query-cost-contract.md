

## 2027-01-01T15:17:32.087Z UTC — superseding authority-fence trigger cost evidence

The exact fixture-shaped blocked BEFORE INSERT and BEFORE DELETE statements each appear in delayed D1 Insights with 1 execution and 0 rows read / 0 rows written. The two permitted evidence UPDATE transitions each measured 2 reads / 2 writes. The blocked readback-saved→started UPDATE returned the expected trigger error; its individual fingerprint is absent, while the 201/17 aggregate across 19 successful statements matches successful statement metadata. Retain that limitation.

Candidate query bounds now include `heartbeat-action-submission-state-update-write` **2/3** and `heartbeat-runtime-record-replace` **2/11**, both with regression coverage. These are candidate-only. The production fence remains uninstalled. No further D1 write experiment is planned. PR #1675 remains draft/unmerged; release 39%.
# D1 per-query pre-execution cost contract

**Reviewed:** 2026-12-31T02:24:58.030Z UTC  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Policy source:** `src/persistence/d1-query-cost-policy.js`

> **Historical baseline note:** This document records the earlier PR #1611 contract as reviewed at 02:24Z. The current candidate PR #1675 retains its 140 exact query variants but replaces the generic initialization envelope with the path-specific startup/public-action budgets documented in `docs/evidence/2026-12-31-d1-workflow-action-cost-envelopes.md`. PR #1675 is still draft and is not production configuration until separately validated, merged and released.

## Coverage

The production D1 catalogues cover **128 exact query IDs plus 12 generated reservation-insert variants** (140 actual catalogue entries across heartbeat, research, community-budget, daily-governor and operation-mode preflight).

There are no generic read/write fallbacks. Unknown IDs fail catalogue construction. The 12 generated reservation-insert variants (three chain depths × two legacy-community settings × two shared-comment-guard settings) use a dedicated bounded policy.

## Enforcement

- Production heartbeat, research, community-budget, daily-governor and operation-mode preflight catalogues set `requireCostBounds: true`.
- `prepareAdmitted` and exact-SQL `prepare(...).bind(...)` reserve the query's worst-case read/write cost **before** provider prepare.
- Batches validate all members and reserve the combined cost before preparing the first provider statement.
- `all` and `run` responses are checked against per-query maxima. Missing or exceeded provider metadata fails closed.
- `first` cannot supply row counters; it is marked unknown rather than inferred as zero. The governor refuses to treat that snapshot as complete.
- Preflight budget: 200 rows read / 12 written (worst-case three-attempt path: current-day insert 5, competing next-day insert 5, then two next-day CAS retries at 1 each).
- Whole non-Workflow heartbeat budget: 200,000 rows read / 18,440 written, including the preflight allowance.
- Workflow step budgets: initialization 150,000 / 7,000; work unit 15,000 / 800; finalization 9,900 / 10,623; settlement 100 / 5. Initialization also preserves the full work-unit, finalization and settlement tail.
- The Workflow step class ceiling is applied after its bounded governor snapshot read and before the work callback. The complete maximum-cost sequence is 175,200 reads and 18,440 writes: preflight 200/12, initialization 150,000/7,000, work unit 15,000/800, finalization 9,900/10,623 and settlement 100/5. This is within the 200,000/18,440 heartbeat cap.
- Only one natural-heartbeat reservation may be in flight. The governor reserves up to the per-heartbeat ceiling and remaining daily working allowance, then replaces that reservation with measured usage at settlement before admitting the next slot. The 3.75m-read / 75k-write daily working ceilings and 25% provider reserve remain the hard limits.
- Write bounds include D1 index-maintenance and trigger writes, not just the number of logical table rows. The local Worker restart test measured 8 writes for a single generic runtime-record insert and 2 for a research-schedule upsert; the policy now admits 11 and 2 respectively. Bulk and bounded multi-row operations are multiplied by their maximum affected rows and index-write factor.
- Examples: community reconciliation is capped at 2,000 rows × 3 writes (6,000); discussion-source cleanup is capped at 2,000 rows × 5 writes (10,000); bulk heartbeat events are capped at 100 × 6 writes (600). These are pre-execution reservations and are checked against actual D1 metadata after execution.


The bounds are worst-case admission reservations, not observed averages. They are based on validated input maxima, bounded source windows, daily ledger ceilings, primary/unique-key lookups, supporting indexes and bounded join fan-out. SQL LIMITs are used where the caller supplies a bounded ID list or a bounded result window. The provider's actual row counters are checked after execution as a second line of defence; a declaration is not a substitute for its SQL/index proof.

## Per-query declarations

The table lists all 128 fixed query IDs and the single generated-family pattern representing 12 runtime variants (140 actual catalogue entries in total). Read and write maxima are reserved before provider prepare; write maxima include the applicable table, primary/secondary-index and trigger effects.

| Query ID | Maximum rows read | Maximum rows written | Bound basis |
|---|---:|---:|---|
| `community-budget-snapshot-read` | 55 | 0 | indexed-4-follow-and-51-comment-window-overflow-sentinels |
| `community-mark-uncertain` | 1 | 2 | reservation-row-and-status-index-update |
| `community-reconciliation-read` | 2,000 | 0 | validated-2000-idempotency-key-array |
| `community-reconciliation-update` | 2,000 | 6,000 | two-thousand-reservation-updates-with-three-row-and-index-writes-each |
| `community-release` | 1 | 3 | reservation-row-two-status-index-updates |
| `community-reservation-by-key-read` | 1 | 0 | unique-idempotency-key |
| `community-reservation-insert` | 5,000 | 4 | reservation-row-primary-and-two-secondary-index-inserts |
| `community-reservation-window-read` | 51 | 0 | indexed-50-action-window-overflow-sentinel |
| `community-settle` | 1 | 3 | reservation-row-two-status-index-updates |
| `community-shared-usage-aggregate-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `daily-governor-insert-state` | 1 | 5 | runtime-governor-row-plus-primary-and-three-shared-indexes |
| `daily-governor-read-latest-snapshot` | 1 | 0 | single-latest-account-snapshot-key |
| `daily-governor-read-records` | 3 | 0 | three-primary-governor-record-keys |
| `daily-governor-update-state-cas` | 1 | 1 | single-governor-row-update |
| `daily-usage-reservation-window-read` | 1,001 | 0 | indexed-daily-ledger-overflow-sentinel |
| `heartbeat-acknowledge-notification-write` | 1 | 3 | notification-row-state-index-and-pending-index-removal |
| `heartbeat-action-submission-state-update-write` | 2 | 3 | submission-row-state-index-pending-index-and-authority-fence-trigger-lookup |
| `heartbeat-ai-invocation-increment` | 1 | 1 | single-counter-row-update |
| `heartbeat-ai-invocation-initialise` | 1,001 | 5 | runtime-record-insert-plus-primary-and-three-shared-indexes |
| `heartbeat-ai-usage-report-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshot-no-legacy-read` | 3,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshot-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshots-no-legacy-read` | 3,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshots-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-daily-usage-reservation-window-read` | 1,001 | 0 | indexed-daily-ledger-overflow-sentinel |
| `heartbeat-due-jobs-fresh-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-due-jobs-higher-priority-recovery-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-due-jobs-recovery-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-event-insert-returning` | 1 | 6 | event-row-plus-primary-shared-and-heartbeat-parent-indexes |
| `heartbeat-events-bulk-insert` | 100 | 600 | one-hundred-event-rows-plus-five-index-writes-per-event |
| `heartbeat-events-by-ids-read` | 2,000 | 0 | validated-2000-id-array |
| `heartbeat-events-by-parent-read` | 2,000 | 0 | indexed-parent-event-window |
| `heartbeat-held-jobs-read` | 2,000 | 0 | indexed-2000-row-window |
| `heartbeat-job-candidate-window-read` | 5,001 | 0 | indexed-job-window-overflow-sentinel |
| `heartbeat-jobs-by-ids-read` | 90 | 0 | validated-90-id-array |
| `heartbeat-lease-acquire-write` | 1 | 1 | single-heartbeat-state-row-update |
| `heartbeat-lease-complete-write` | 1 | 1 | single-heartbeat-state-row-update |
| `heartbeat-link-notification-reply-job-write` | 2 | 3 | notification-row-state-index-and-pending-index-write |
| `heartbeat-notification-comment-page-state-delete-write` | 1 | 6 | cursor-row-delete-plus-primary-shared-and-retry-indexes |
| `heartbeat-notification-comment-page-states-by-ids-read` | 90 | 0 | validated-90-id-array |
| `heartbeat-notification-draft-pacing-release-write` | 1 | 5 | runtime-record-delete-plus-primary-and-three-shared-indexes |
| `heartbeat-notification-expiry-job` | 2 | 10 | job-row-plus-primary-unique-parent-and-four-job-index-writes |
| `heartbeat-notification-expiry-record` | 1 | 7 | notification-row-plus-three-unique-parent-state-and-pending-index-writes |
| `heartbeat-notification-page-checkpoint` | 1 | 5 | runtime-cursor-upsert-plus-primary-and-three-shared-indexes |
| `heartbeat-notification-scan-checkpoint` | 1 | 5 | runtime-cursor-upsert-plus-primary-and-three-shared-indexes |
| `heartbeat-notifications-by-ids-read` | 90 | 0 | validated-90-id-array |
| `heartbeat-open-jobs-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-operation-mode-versioned-update-write` | 1 | 1 | single-operation-mode-row-update |
| `heartbeat-outstanding-jobs-read` | 2,000 | 0 | indexed-2000-row-window |
| `heartbeat-pending-notification-comment-page-states-read` | 500 | 0 | partial-index-pending-page-window |
| `heartbeat-pending-notifications-read` | 500 | 0 | indexed-pending-notification-window |
| `heartbeat-pending-notifications-with-jobs-read` | 1,000 | 0 | bounded-notification-window-and-primary-job-lookups |
| `heartbeat-pending-public-action-submissions-read` | 8,000 | 0 | 2000-submissions-plus-intent-job-and-outcome-lookups |
| `heartbeat-pending-usage-reservation-for-action-read` | 1 | 0 | indexed-pending-action-reservation-key |
| `heartbeat-pending-usage-reservation-for-job-read` | 2,000 | 0 | indexed-2000-open-reservation-window-before-job-filter |
| `heartbeat-post-slots-by-day-read` | 2,000 | 0 | indexed-day-window |
| `heartbeat-public-action-history-read` | 4,000 | 0 | bounded-2000-intent-window-and-outcome-lookups |
| `heartbeat-public-action-intent-history-read` | 1,001 | 0 | indexed-history-window-overflow-sentinel |
| `heartbeat-public-action-states-for-jobs-read` | 360 | 0 | 90-job-ids-with-latest-intent-intent-row-and-outcome-lookups |
| `heartbeat-public-action-submission-start-write` | 4 | 2 | submission-row-and-state-index |
| `heartbeat-recent-public-comments-read` | 4,000 | 0 | bounded-2000-comment-window-and-parent-lookups |
| `heartbeat-recoverable-held-jobs-read` | 8,000 | 0 | 2000-held-jobs-plus-intent-submission-and-outcome-lookups |
| `heartbeat-report-upsert-returning` | 1 | 5 | report-row-plus-primary-and-three-shared-indexes |
| `heartbeat-research-record-save` | 1 | 7 | research-row-three-secondary-indexes-and-two-generation-trigger-writes |
| `heartbeat-retire-notification-write` | 1 | 3 | notification-row-state-index-and-pending-index-removal |
| `heartbeat-runtime-record-by-type-id-read` | 1 | 0 | primary-record-key |
| `heartbeat-runtime-record-by-type-idempotency-read` | 1 | 0 | indexed-idempotency-key |
| `heartbeat-runtime-record-by-type-secondary-key-read` | 1 | 0 | indexed-secondary-key |
| `heartbeat-runtime-record-by-type-tertiary-key-read` | 1 | 0 | indexed-tertiary-key |
| `heartbeat-runtime-record-insert` | 1 | 11 | runtime-row-plus-primary-three-shared-three-unique-and-three-job-index-writes |
| `heartbeat-runtime-record-replace` | 2 | 11 | target-row-lookup-plus-singleton-authority-fence-lookup-and-runtime-index-writes |
| `heartbeat-runtime-records-by-type-list` | 2,000 | 0 | indexed-2000-row-window |
| `heartbeat-shared-comment-reply-budget-snapshot-read` | 6,000 | 0 | daily-reservation-and-community-ledger-caps |
| `heartbeat-stale-action-intent-owners-read` | 30,000 | 0 | bounded-owner-sources, materialized indexed-2001-terminal-job-window overflow sentinel, latest-attempt lookups and 2001-action sentinel |
| `heartbeat-stale-community-reservation-candidates-read` | 4,002 | 0 | 2001-community-window-plus-owner-job-lookups |
| `heartbeat-stale-running-jobs-read` | 2,001 | 0 | indexed-stale-job-window-overflow-sentinel |
| `heartbeat-stale-usage-reservation-candidates-read` | 4,002 | 0 | 2001-reservation-window-plus-owner-job-lookups |
| `heartbeat-submitted-post-attempt-count-read` | 1,000 | 0 | daily-post-attempt-ledger-cap |
| `heartbeat-usage-reservation-by-id-read` | 1 | 0 | primary-reservation-key |
| `heartbeat-usage-reservation-for-action-read` | 1 | 0 | indexed-action-reservation-key |
| `heartbeat-usage-reservation-increment` | 1 | 1 | single-counter-row-update |
| `heartbeat-usage-reservation-initialise` | 1,001 | 5 | runtime-record-insert-plus-primary-and-three-shared-indexes |
| `heartbeat-usage-reservation-mark-unknown-write` | 1 | 3 | reservation-row-and-two-status-indexes |
| `heartbeat-usage-reservation-settle-write` | 1 | 4 | reservation-row-two-status-indexes-and-pending-index-removal |
| `operation-mode-preflight` | 1 | 0 | singleton-primary-key |
| `research-candidate-scan-anchor-read` | 1 | 0 | indexed-keyset-anchor |
| `research-candidate-scan-cursor-checkpoint` | 1 | 1 | single-cursor-row-update |
| `research-candidate-scan-cursor-claim` | 1 | 1 | single-cursor-row-update |
| `research-candidate-scan-cursor-complete` | 2 | 1 | single-cursor-row-update |
| `research-candidate-scan-cursor-create` | 1 | 2 | cursor-row-and-primary-key-index |
| `research-candidate-scan-cursor-read` | 1 | 0 | primary-cursor-key |
| `research-candidate-scan-generation-read` | 1 | 0 | primary-generation-key |
| `research-candidate-scan-page-read` | 2,050 | 0 | bounded-2000-page-and-50-exclusion-keys |
| `research-deferred-retry-claim` | 1 | 3 | research-row-and-generation-row-plus-primary-index |
| `research-discussion-candidate-work-units-read` | 2,000 | 0 | indexed-2000-candidate-window |
| `research-discussion-checkpoint-window` | 2,001 | 0 | primary-id-range-overflow-sentinel |
| `research-discussion-discovery-context-with-candidates-read` | 10,000 | 0 | four-bounded-2000-history-windows-and-join-lookups |
| `research-discussion-discovery-context-without-candidates-read` | 6,003 | 0 | three-bounded-2001-history-windows-including-overflow-sentinels |
| `research-due-joined-conversations-read` | 2,200 | 0 | bounded-2000-due-window-and-join-lookups |
| `research-finalization-plan-cleanup` | 1 | 5 | plan-row-delete-plus-primary-and-three-secondary-indexes |
| `research-finalization-record-upsert` | 1 | 5 | finalization-row-plus-primary-and-three-secondary-indexes |
| `research-finalization-schedule-upsert` | 1 | 2 | schedule-row-and-primary-key-index |
| `research-finalization-source-cleanup` | 2,000 | 10,000 | two-thousand-source-row-deletes-plus-five-table-and-index-writes-per-row |
| `research-learning-record-save` | 1 | 4 | learning-row-primary-unique-post-and-observed-index-writes |
| `research-learning-records-read` | 2,000 | 0 | indexed-learning-history-window |
| `research-next-discussion-candidate-work-unit-read` | 2,050 | 0 | bounded-2000-candidate-window-and-50-exclusion-keys |
| `research-next-joined-conversation-work-unit-read` | 2,000 | 0 | indexed-2000-recent-joined-conversation-window |
| `research-record-by-id-read` | 1 | 0 | primary-research-record-key |
| `research-record-create-if-absent` | 1 | 7 | research-row-primary-three-secondary-and-generation-trigger-writes |
| `research-record-upsert` | 2 | 7 | primary-key-conflict-lookup-plus-update-row-and-index-trigger-writes |
| `research-records-by-kind-lane-read` | 4,001 | 0 | bounded-2001-candidate-window-and-result-window |
| `research-records-by-kind-read` | 2,000 | 0 | indexed-kind-history-window |
| `research-records-by-lane-read` | 2,000 | 0 | composite-lane-created-id-index |
| `research-records-read` | 2,000 | 0 | indexed-research-history-window |
| `research-scan-anchor-read` | 1 | 0 | indexed-keyset-anchor |
| `research-scan-best-candidates-read` | 104 | 0 | 51-candidate-keys-plus-cursor-generation-and-record-lookups |
| `research-scan-cursor-checkpoint` | 1 | 1 | single-cursor-row-update |
| `research-scan-cursor-claim` | 1 | 1 | single-cursor-row-update |
| `research-scan-cursor-complete` | 2 | 1 | single-cursor-row-update |
| `research-scan-cursor-create` | 1 | 2 | cursor-row-and-primary-key-index |
| `research-scan-cursor-read` | 1 | 0 | primary-cursor-key |
| `research-scan-generations-read` | 4 | 0 | four-fixed-generation-keys |
| `research-scan-page-read` | 2,000 | 0 | indexed-keyset-page |
| `research-schedule-by-name-read` | 1 | 0 | primary-schedule-key |
| `research-schedule-by-name-update` | 1 | 2 | schedule-row-and-primary-key-index |
| `research-task-claim` | 1 | 3 | research-row-and-generation-row-plus-primary-index |
| `research-task-update-claimed` | 1 | 3 | research-row-and-generation-row-plus-primary-index |
| `research-vote-decision-claim` | 1 | 5 | vote-record-plus-primary-and-three-secondary-indexes |
| `heartbeat-usage-reservation-insert-* (12 variants)` | 5,000 | 5 | bounded daily ledger plus primary and three secondary index writes |

## Remaining verification and release gates

- Stale-run terminal-job recovery now requires the partial index `idx_rusty_runtime_terminal_jobs_updated` from separate migration 0013. Its manual-only, hash-pinned migration workflow is in supporting PR #1635; it is not applied. Worker deployment remains blocked until migrations 0012 and 0013 are separately applied and verified.

- Exact-head CI passed on source head `60702a5665ff79acd6b9ee5a3d93c6c3d549e1ad`: 2,822 tests passed, zero failed; the workflow also passed 199 workflow tests, 11 YAML checks, two byte-identical production builds and all isolated dry-runs. The six required workflows are green. Offline CPU profiles are diagnostic only.
- The explicit pre-prepare cost contract is implemented for all catalogue entries. Final SQL-plan/index evidence review remains focused on the multi-join recovery and aggregate queries; any query whose real plan can exceed its declared bound must be corrected or denied before prepare. Do not claim a query-plan guarantee beyond the reviewed SQL/index evidence.
- Account-wide Insights coverage is checked using Cloudflare's D1 Insights databases endpoint, exact UTC query window, returned count and 1,000-database truncation guard. It includes usage across all batches and databases with usage, including deleted databases. Cloudflare says usage appears a few minutes after a batch but publishes no maximum delay or completeness watermark; snapshots therefore remain explicitly `estimated`, not provider-certified temporally complete. Provider reference: https://developers.cloudflare.com/api/d1/insights/methods/databases/
- Migrations 0010 and 0011 are already applied and verified in production: [0010 workflow](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52675610715) and [0011 workflow](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677997669). Paging migration 0012 is merged to `main` through PR #1634 and was applied and verified by the separately approved manual workflow run [52890261035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52890261035) at 2026-12-31T02:58:48Z UTC. The Worker must not be deployed until every additional supporting migration is separately applied and verified.

## Safety

No live Cloudflare/D1 query, production migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.


## Later status correction — 2026-12-31T03:05:20Z UTC

- The no-candidate discovery query cost is 6,003 rows: three active source windows, each capped at 2,001 rows including its overflow sentinel.
- The candidate-included variant now forces its discussion-candidate source window through `idx_rusty_research_kind_created_id`. The remaining no-candidate placeholder CTE was found to reference the research-history table despite an always-false predicate; its zero-row constant projection repair is recorded in `docs/evidence/2026-12-31-research-discovery-empty-window-plan-postchange.md`.
- Production migration 0012 was applied and verified by the separately approved manual workflow run [52890261035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52890261035), completed successfully at 2026-12-31T02:58:48Z UTC. It verified the migration ledger row, both paging indexes, both paging tables and all four generation triggers. This does not deploy the Worker.


## 2026-12-31T03:14:30Z UTC — terminal-owner lookup join order correction

The terminal uncertain-owner branch now uses explicit `CROSS JOIN` order for intent and outcome lookups, forcing the bounded 2,000-job window to drive exact primary-key reads. The latest-attempt lookup remains a one-row parent-index seek. The current-run created-at range and final materialized latest-intent exact-key lookup remain separate, unchanged paths.

The plan regression now rejects a type-only primary-index lookup for the intent alias, while retaining the exact-key count, created-at range and bounded latest-intent driver checks. Acceptance remains pending exact-head local SQLite plan and full-suite CI.


## 2026-12-31T03:22:41Z UTC — terminal-owner overflow sentinel correction

The terminal uncertain-owner source used the supporting partial index and an ordered 2,000-row window, but its own source cap lacked the extra row needed to prove overflow. The downstream `owner_candidates` count could therefore never see a 2,001st terminal owner, even though later combined owner sources used a 2,001-row sentinel. A 2,001st eligible terminal job could be silently omitted and the set misreported as complete.

The terminal indexed window now fetches 2,001 rows. A new local SQLite regression inserts 2,001 eligible terminal jobs, each with a latest uncertain intent and matching outcome, then proves inspection reports `overflow`, marks the set unsafe, and refuses stale-lease release. The test fixture uses the same partial index from supporting migration PR #1635; that migration remains draft and is not applied to production.

This raises the terminal source's worst-case candidate window by one row only. The existing 30,000-row pre-prepare ceiling still needs confirmation against the exact-head full query accounting and tests; this note does not claim that confirmation. Migration 0012 remains applied and verified by run 52890261035.

No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-31T03:25:00Z UTC — terminal-job query-plan fixture alignment

The terminal-job source is now materialized once from the 2,001-row partial-index window, and the owner count takes the larger of the joined owner count and the terminal source count. This ensures a terminal source overflow is visible even when later intent/outcome joins filter rows away.

The local query-plan test now captures the query after its additional CTE and explicitly requires both materialization and the partial updated-at index. The local Worker restart integration test also applies the 0013 SQL mirror to its isolated D1 after migrations 0010–0012. Migration 0013 remains unapplied in production and requires separate approval.


## 2026-12-31T03:27:00Z UTC — joined-conversation source index proof

Both due-conversation selectors retain their 2,000-row source windows but now explicitly use the existing `idx_rusty_research_kind_created_id` index from migration 0007. A new local SQLite plan regression executes both repository methods, captures the exact SQL and bindings, requires the named composite index, and rejects a full research-history table scan.

The stale terminal-job source is a materialized 2,001-row window using the partial index from supporting migration 0013. Its owner count preserves the overflow signal even if later intent/outcome filters reduce the qualifying owners. The 30,000-row read reservation remains in place with the bounded owner sources, materialized terminal window, latest-attempt lookups and 2,001 action-row sentinel included in its documented basis; exact-head full CI remains the acceptance gate.

Production migration 0012 remains applied and verified by run 52890261035. Supporting migration 0013 was merged to `main` by PR #1635 (merge commit `eceaa53c50e703321fe13b48c7789044a51ea6ed`) at 2026-12-31T03:28:47Z UTC; it remains unapplied to production pending its separately approved manual workflow. No production D1 query, migration, Workflow dispatch, Worker deployment, synthetic heartbeat or public Moltbook action occurred.


## 2026-12-31T03:29:11Z UTC — stale-owner query capture alignment

Both stale-owner query-plan test hooks now match the leading `terminal_job_candidates AS MATERIALIZED` CTE. The bulk public-action state binding assertion reads the sole argument at parameter zero. Production SQL is unchanged; fresh exact-head source CI is required.


## 2026-12-31T03:29:53Z UTC — capture actual SQLite prepare calls in stale recovery tests

The stale-owner tests were still patching the outer D1 adapter after the repository had captured its prepare method. That interception point was too late, so the tests could not observe the SQL that actually reached the in-memory SQLite connection. The query executed and returned the expected recovery result, but the test failed before reaching EXPLAIN.

The two tests now intercept the raw in-memory `DatabaseSync.prepare` method and capture the exact bound values when the target statement's `all()` executes. This keeps the EXPLAIN assertion tied to the real SQL and parameters. No production SQL, index, admission bound or recovery behavior changes.

No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-31T03:31:12Z UTC — terminal candidate covering-index refinement

The terminal candidate CTE now projects only `record_id`, the only field consumed downstream. The partial index from migration 0013 contains both the updated-at ordering key and record ID, so the local SQLite plan should be able to satisfy this 2,001-row window with a covering-index read. The regression assertion accepts either ordinary or covering-index wording but still requires the exact partial index and updated-at range. The overflow sentinel, ordering and row cap are unchanged.

Supporting migration 0013 was merged to `main` by PR #1635 (merge commit `eceaa53c50e703321fe13b48c7789044a51ea6ed`) at 2026-12-31T03:28:47Z UTC. It remains unapplied to production pending its separately approved manual workflow. Migration 0012 remains applied and verified by run 52890261035.

No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.


## 2026-12-31T03:36:20Z UTC — exact-head full release validation completed

Candidate source head `da93385c9137dce488b3f4c4b8f02c1fde1979d7` passed all six required exact-head workflows: source CI run 52894800358 (2,832/2,832 tests; 199 workflow tests and 11 release-validator tests also passed), fast feedback run 52894800407 (2,832/2,832), offline CPU profile run 52894800447, independent Cron watchdog run 52894800362, first-pass writing regression run 52894800339, and offline verification run 52894800342. The source workflow generated the exact-SHA production candidate and manifest; arithmetic/post benchmarks passed 10/10 and comment/notification draft checks passed 100/100 with zero Cloudflare resource use. Offline CPU is local diagnostic evidence only.

Migration 0012 was applied and verified by owner-approved run 52890261035 at 02:58:48Z. Supporting migration 0013 and its storage-preflight hardening are merged to main by PRs #1635 and #1638, but 0013 remains unapplied and its manual workflow undispatched. PR #1611 remains draft because its merge triggers controlled Worker deployment; migration 0013 application/verification and fresh Worker deployment approval remain separate gates. No live Cloudflare/D1 operation or public action occurred.


## 2026-12-31T03:39:05Z UTC — migration 0013 exact-definition verification gate merged

PR #1639 merged to main at `cb8d021a37207ac9932770f5f981008bd37be7d3` (source CI run 52894906344 passed). The manual workflow's preflight now inspects the existing `sqlite_master.sql` definition and fails closed unless it exactly matches the reviewed partial index definition. Post-apply verification checks the migration ledger, exact stored SQL and EXPLAIN access path. Migration 0013 remains unapplied and undispatched; separate explicit approval and a successful live preflight are still required.

Exact Worker candidate documentation head `99ac2f1d68fd46489de439727ca735659e6c4f56` passed all six required checks: source CI run 52895171403 (2,832/2,832), fast feedback 52895171343 (2,832/2,832), offline CPU profile 52895171290, Cron watchdog 52895171311, first-pass writing 52895171346 and offline verification 52895171288. No production operation occurred.


## 2026-12-31T10:25:04Z UTC — public-action path budget correction

The old generic work-unit ceiling did not cover the bounded public-action preparation call graph. The candidate now gives the `public-write` phase its own 150,000-read / 7,400-write envelope. A conservative due-selection query-family sum is 136,521 reads; stale-run recovery is separately bounded at 42,095 reads / 6,062 writes. These are source-derived maxima, not average action costs.

Startup is 25,000 / 400 (bounded post-slot reconciliation); ordinary research/notification work remains 15,000 / 800; finalization remains 9,900 / 10,623; settlement 100 / 5. Including preflight 200 / 12, the maximum documented sequence is 185,200 reads / 18,440 writes, inside the existing 200,000 / 18,440 heartbeat cap.

The candidate now requires the full 200,000 / 18,440 reservation before D1-dependent Workflow work starts. If the full burst does not fit, the heartbeat is status-only and performs no D1-dependent work or public action. The 75% working ceilings and 25% Free reserve are unchanged. Per-query actual-cost telemetry remains evidence only; it cannot automatically lower static query bounds or reservations. Exact-head CI is pending; no production deployment is claimed.


## 2026-12-31T10:40:40Z UTC — stale-recovery batch bounds and corrected path sums

The recovery path is now explicitly bounded so its write envelope cannot be consumed by an arbitrarily large stale backlog:

- At most 2 pre-publication post jobs are abandoned per recovery pass.
- At most 100 total usage reservations are settled per pass across action-owned, post-owned and orphaned AI reservations.
- The public action reconciliation path remains capped at 2 public readbacks per pass.
- If a cap is reached, remaining jobs/reservations stay pending; the final stale-run inspection keeps the old lease held and the next natural heartbeat resumes. No new heartbeat or public write starts while recovery is incomplete.

Updated conservative sums: startup 12,140 reads / 176 writes; stale recovery 42,099 reads / 6,542 writes. The stale write sum includes the 6,000-write community reconciliation, two bounded action-reconciliation envelopes, two pre-publication job updates and 100 usage settlements at four writes each. Both remain below the 25,000/400 startup and 150,000/7,400 public-action phase ceilings.

Latest exact code/test head `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0` passed full source CI (2,865/2,865), fast feedback (2,721/2,721 across 142 files), offline CPU profile and first-pass writing regression. Reproducible production build/archive, exact-SHA proof, dry-run artifact upload and isolated build/runtime checks passed. Draft PR #1675 remains unmerged; production unchanged.


## 2027-01-01 authority-fence trigger cost correction

A controlled provider experiment on Rusty's retired candidate-test D1 database used the exact fixture-shaped BEFORE UPDATE trigger. Both permitted action-submission evidence transitions returned 2 rows read / 2 rows written. The extra read is the singleton fence lookup; the existing 3-row write reservation remains conservative. The `heartbeat-action-submission-state-update-write` declaration above is therefore corrected to 2 reads / 3 writes.

The exact fixture BEFORE INSERT trigger's blocked action_submission INSERT appeared in delayed D1 Insights with 0 rows read / 0 rows written. The blocked readback-saved→started update returned `SQLITE_CONSTRAINT_TRIGGER`, but its delayed query fingerprint was not yet present. The BEFORE DELETE abort path was not measured. No conclusion is claimed for those unobserved failed-query fingerprints.

The probe used only the retired Rusty candidate-test database; the production fence fixture remains test-only, and no production migration or activation occurred. The new bound has a regression assertion in `tests/persistence/d1-usage-meter.test.js`. Exact-head CI remains the acceptance gate for the source/test correction.


## 2027-01-01T15:50:00Z UTC — live query-cost incident reconciliation

- Natural Workflow `rusty-online-20261231101500000` reported `research-record-upsert` at 2 rows read / 4 rows written. At that point the deployed candidate's bound was 1 / 7, so admission correctly failed closed before accepting the over-bound result.
- The current consolidated source already has the corrected bound 2 / 7. Its offline meter regression accepts measured 2 / 4 and rejects 3 / 4; the source bound is not widened beyond the observed read maximum and existing write ceiling.
- This table is now aligned with `src/persistence/d1-query-cost-policy.js` and `tests/persistence/d1-usage-meter.test.js`. This resolves the source/documentation mismatch; it does not prove every production query has current provider metadata or close the separate trigger-abort billing question.
- No production D1 query, write, migration or Worker operation was performed for this reconciliation.
