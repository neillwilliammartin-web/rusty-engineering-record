# D1 per-query pre-execution cost contract

**Recorded:** 2026-12-31T01:55:05.918Z UTC  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Policy source:** `src/persistence/d1-query-cost-policy.js`

## Coverage

The production D1 query catalogues now require a finite, explicit maximum for rows read and rows written before a provider statement can be prepared. The reviewed map covers **128 exact query IDs plus all 12 generated variants of the parameterised reservation-insert family** (140 actual catalogue entries across heartbeat, research, community-budget, daily-governor and operation-mode preflight).

There are no generic read/write fallback bounds. An unclassified query ID fails catalogue construction. The 12 parameterised `heartbeat-usage-reservation-insert-*` variants (three chain depths × two legacy-community settings × two shared-comment-guard settings) use a dedicated bounded policy.

## Enforcement

- Heartbeat, research, community-budget, daily-governor and operation-mode preflight catalogues all set `requireCostBounds: true`.
- `prepareAdmitted` and exact-SQL `prepare(...).bind(...)` reserve the query's worst-case read/write cost **before** calling the provider's `prepare`.
- Admitted batches validate every member and reserve the sum of all query bounds before preparing the first provider statement.
- `all` and `run` responses are checked against the declared per-query maxima. Missing or exceeded provider metadata fails closed.
- `first` cannot supply row counters; it is recorded as unknown rather than inferred as zero. The daily governor consequently refuses to treat that usage snapshot as complete.
- Preflight budget: 200 rows read / 5 written.
- Whole non-Workflow heartbeat budget: 200,000 rows read / 4,000 written.
- Workflow step ceilings: initialization 30,000 / 500; work unit 15,000 / 250; finalization 9,900 / 145; settlement 100 / 5.
- A step's class-specific ceiling is applied after its bounded governor snapshot read and before its work callback.

The bounds are based on validated input-array maxima, bounded source windows, daily ledger ceilings, primary/unique-key lookups, and the corresponding indexed query paths. They are conservative maxima, not averages or observed usage.

## Per-query declarations

| Query ID | Maximum rows read | Maximum rows written | Bound basis |
|---|---:|---:|---|
| `community-budget-snapshot-read` | 55 | 0 | indexed-4-follow-and-51-comment-window-overflow-sentinels |
| `community-mark-uncertain` | 1 | 1 | single-reservation-key |
| `community-reconciliation-read` | 2,000 | 0 | validated-2000-idempotency-key-array |
| `community-reconciliation-update` | 2,000 | 2,000 | validated-2000-key-arrays |
| `community-release` | 1 | 1 | single-reservation-key |
| `community-reservation-by-key-read` | 1 | 0 | unique-idempotency-key |
| `community-reservation-insert` | 5,000 | 1 | bounded-daily-usage-and-community-ledgers |
| `community-reservation-window-read` | 51 | 0 | indexed-50-action-window-overflow-sentinel |
| `community-settle` | 1 | 1 | single-reservation-key |
| `community-shared-usage-aggregate-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `daily-governor-insert-state` | 1 | 1 | single-governor-day-key |
| `daily-governor-read-latest-snapshot` | 1 | 0 | single-latest-account-snapshot-key |
| `daily-governor-read-records` | 3 | 0 | three-primary-governor-record-keys |
| `daily-governor-update-state-cas` | 1 | 1 | single-governor-day-key |
| `daily-usage-reservation-window-read` | 1,001 | 0 | indexed-daily-ledger-overflow-sentinel |
| `heartbeat-acknowledge-notification-write` | 1 | 1 | single-notification-key |
| `heartbeat-action-submission-state-update-write` | 1 | 1 | single-submission-record-key |
| `heartbeat-ai-invocation-increment` | 1 | 1 | daily-counter-primary-key |
| `heartbeat-ai-invocation-initialise` | 1,001 | 1 | daily-ledger-window-and-single-row-insert |
| `heartbeat-ai-usage-report-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshot-no-legacy-read` | 3,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshot-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshots-no-legacy-read` | 3,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshots-read` | 4,000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-daily-usage-reservation-window-read` | 1,001 | 0 | indexed-daily-ledger-overflow-sentinel |
| `heartbeat-due-jobs-fresh-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-due-jobs-higher-priority-recovery-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-due-jobs-recovery-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-event-insert-returning` | 1 | 1 | single-event-key |
| `heartbeat-events-bulk-insert` | 100 | 100 | validated-bulk-values-array |
| `heartbeat-events-by-ids-read` | 2,000 | 0 | validated-2000-id-array |
| `heartbeat-events-by-parent-read` | 2,000 | 0 | indexed-parent-event-window |
| `heartbeat-held-jobs-read` | 2,000 | 0 | indexed-2000-row-window |
| `heartbeat-job-candidate-window-read` | 5,001 | 0 | indexed-job-window-overflow-sentinel |
| `heartbeat-jobs-by-ids-read` | 90 | 0 | validated-90-id-array |
| `heartbeat-lease-acquire-write` | 1 | 1 | heartbeat-singleton-key |
| `heartbeat-lease-complete-write` | 1 | 1 | heartbeat-singleton-key |
| `heartbeat-link-notification-reply-job-write` | 2 | 2 | one-job-and-one-notification |
| `heartbeat-notification-comment-page-state-delete-write` | 1 | 1 | single-cursor-key |
| `heartbeat-notification-comment-page-states-by-ids-read` | 90 | 0 | validated-90-id-array |
| `heartbeat-notification-draft-pacing-release-write` | 1 | 1 | single-notification-key |
| `heartbeat-notification-expiry-job` | 2 | 2 | one-job-and-one-notification |
| `heartbeat-notification-expiry-record` | 1 | 1 | single-record-key |
| `heartbeat-notification-page-checkpoint` | 1 | 1 | single-cursor-key |
| `heartbeat-notification-scan-checkpoint` | 1 | 1 | single-cursor-key |
| `heartbeat-notifications-by-ids-read` | 90 | 0 | validated-90-id-array |
| `heartbeat-open-jobs-read` | 30,006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-operation-mode-versioned-update-write` | 1 | 1 | operation-mode-singleton-key |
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
| `heartbeat-public-action-submission-start-write` | 4 | 1 | submission-row-owner-outcome-and-reservation-lookups |
| `heartbeat-recent-public-comments-read` | 4,000 | 0 | bounded-2000-comment-window-and-parent-lookups |
| `heartbeat-recoverable-held-jobs-read` | 8,000 | 0 | 2000-held-jobs-plus-intent-submission-and-outcome-lookups |
| `heartbeat-report-upsert-returning` | 1 | 1 | single-report-key |
| `heartbeat-research-record-save` | 1 | 3 | single-research-record-plus-two-generation-trigger-writes |
| `heartbeat-retire-notification-write` | 1 | 1 | single-notification-key |
| `heartbeat-runtime-record-by-type-id-read` | 1 | 0 | primary-record-key |
| `heartbeat-runtime-record-by-type-idempotency-read` | 1 | 0 | indexed-idempotency-key |
| `heartbeat-runtime-record-by-type-secondary-key-read` | 1 | 0 | indexed-secondary-key |
| `heartbeat-runtime-record-by-type-tertiary-key-read` | 1 | 0 | indexed-tertiary-key |
| `heartbeat-runtime-record-insert` | 1 | 1 | single-runtime-record-key |
| `heartbeat-runtime-record-replace` | 1 | 1 | single-runtime-record-key |
| `heartbeat-runtime-records-by-type-list` | 2,000 | 0 | indexed-2000-row-window |
| `heartbeat-shared-comment-reply-budget-snapshot-read` | 6,000 | 0 | daily-reservation-and-community-ledger-caps |
| `heartbeat-stale-action-intent-owners-read` | 30,000 | 0 | bounded-10000-owner-sources-and-2001-action-sentinel |
| `heartbeat-stale-community-reservation-candidates-read` | 4,002 | 0 | 2001-community-window-plus-owner-job-lookups |
| `heartbeat-stale-running-jobs-read` | 2,001 | 0 | indexed-stale-job-window-overflow-sentinel |
| `heartbeat-stale-usage-reservation-candidates-read` | 4,002 | 0 | 2001-reservation-window-plus-owner-job-lookups |
| `heartbeat-submitted-post-attempt-count-read` | 1,000 | 0 | daily-post-attempt-ledger-cap |
| `heartbeat-usage-reservation-by-id-read` | 1 | 0 | primary-reservation-key |
| `heartbeat-usage-reservation-for-action-read` | 1 | 0 | indexed-action-reservation-key |
| `heartbeat-usage-reservation-increment` | 1 | 1 | daily-counter-primary-key |
| `heartbeat-usage-reservation-initialise` | 1,001 | 1 | daily-ledger-window-and-single-row-insert |
| `heartbeat-usage-reservation-mark-unknown-write` | 1 | 1 | single-reservation-key |
| `heartbeat-usage-reservation-settle-write` | 1 | 1 | single-reservation-key |
| `operation-mode-preflight` | 1 | 0 | singleton-primary-key |
| `research-candidate-scan-anchor-read` | 1 | 0 | indexed-keyset-anchor |
| `research-candidate-scan-cursor-checkpoint` | 1 | 1 | single-cursor-key |
| `research-candidate-scan-cursor-claim` | 1 | 1 | single-cursor-key |
| `research-candidate-scan-cursor-complete` | 2 | 1 | cursor-and-generation-key-lookups |
| `research-candidate-scan-cursor-create` | 1 | 1 | single-cursor-key |
| `research-candidate-scan-cursor-read` | 1 | 0 | primary-cursor-key |
| `research-candidate-scan-generation-read` | 1 | 0 | primary-generation-key |
| `research-candidate-scan-page-read` | 2,050 | 0 | bounded-2000-page-and-50-exclusion-keys |
| `research-deferred-retry-claim` | 1 | 2 | single-record-plus-generation-trigger |
| `research-discussion-candidate-work-units-read` | 2,000 | 0 | indexed-2000-candidate-window |
| `research-discussion-checkpoint-window` | 2,001 | 0 | primary-id-range-overflow-sentinel |
| `research-discussion-discovery-context-with-candidates-read` | 10,000 | 0 | four-bounded-2000-history-windows-and-join-lookups |
| `research-discussion-discovery-context-without-candidates-read` | 6,000 | 0 | three-bounded-2000-history-windows |
| `research-due-joined-conversations-read` | 2,200 | 0 | bounded-2000-due-window-and-join-lookups |
| `research-finalization-plan-cleanup` | 1 | 1 | single-plan-key |
| `research-finalization-record-upsert` | 1 | 1 | single-finalization-record-key |
| `research-finalization-schedule-upsert` | 1 | 1 | single-schedule-key |
| `research-finalization-source-cleanup` | 2,000 | 2,000 | prechecked-2000-id-prefix-window |
| `research-learning-record-save` | 1 | 1 | single-learning-record-key |
| `research-learning-records-read` | 2,000 | 0 | indexed-learning-history-window |
| `research-next-discussion-candidate-work-unit-read` | 2,050 | 0 | bounded-2000-candidate-window-and-50-exclusion-keys |
| `research-next-joined-conversation-work-unit-read` | 2,000 | 0 | indexed-2000-recent-joined-conversation-window |
| `research-record-by-id-read` | 1 | 0 | primary-research-record-key |
| `research-record-create-if-absent` | 1 | 2 | single-record-plus-generation-trigger |
| `research-record-upsert` | 1 | 3 | single-record-plus-old-and-new-generation-trigger |
| `research-records-by-kind-lane-read` | 4,001 | 0 | bounded-2001-candidate-window-and-result-window |
| `research-records-by-kind-read` | 2,000 | 0 | indexed-kind-history-window |
| `research-records-by-lane-read` | 2,000 | 0 | composite-lane-created-id-index |
| `research-records-read` | 2,000 | 0 | indexed-research-history-window |
| `research-scan-anchor-read` | 1 | 0 | indexed-keyset-anchor |
| `research-scan-best-candidates-read` | 104 | 0 | 51-candidate-keys-plus-cursor-generation-and-record-lookups |
| `research-scan-cursor-checkpoint` | 1 | 1 | single-cursor-key |
| `research-scan-cursor-claim` | 1 | 1 | single-cursor-key |
| `research-scan-cursor-complete` | 2 | 1 | cursor-and-generation-key-lookups |
| `research-scan-cursor-create` | 1 | 1 | single-cursor-key |
| `research-scan-cursor-read` | 1 | 0 | primary-cursor-key |
| `research-scan-generations-read` | 4 | 0 | four-fixed-generation-keys |
| `research-scan-page-read` | 2,000 | 0 | indexed-keyset-page |
| `research-schedule-by-name-read` | 1 | 0 | primary-schedule-key |
| `research-schedule-by-name-update` | 1 | 1 | single-schedule-key |
| `research-task-claim` | 1 | 2 | single-record-plus-generation-trigger |
| `research-task-update-claimed` | 1 | 2 | single-record-plus-generation-trigger |
| `research-vote-decision-claim` | 1 | 1 | single-vote-decision-key |
| `heartbeat-usage-reservation-insert-*` | 5,000 | 1 | bounded-daily-ledger-and-json-chain |

## Remaining verification

The source tests must still pass on the exact candidate head. The policy is a source-level worst-case contract; the final evidence pass must continue checking SQL plans/index support and ensure schema prerequisites are activated before Worker deployment. In particular, the lane and learning-history composite indexes and durable paging tables/triggers are in migration 0012, which is merged to `main` but has not been applied to production.

This closes the previous **missing universal declaration/enforcement** gap, subject to exact-head CI and SQL-plan review. It does not make account-wide Insights temporally complete: Cloudflare returns account-wide database totals and an exact requested window, but documents that data becomes available only a few minutes after batches and does not publish a maximum delay or completeness watermark. The reconciler therefore remains explicitly `estimated`.

## Safety

No live Cloudflare/D1 query, production migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.

## 2026-12-31T02:00:09.523Z UTC — validation guard correction

- Source review found the optional `validated-catalogue-read-window` SQL guard used an over-escaped word-boundary pattern. No current policy entry uses this basis, so existing production query admission was not affected; however, the guard would incorrectly reject a future correctly bounded query using that evidence class.
- Corrected the expression to match the SQL keyword `LIMIT` as a word, not the literal characters `\\b`.
- Added a regression proving a query with `LIMIT ?` is accepted and the same query without a `LIMIT` clause is rejected during catalogue construction.
- This is a narrow validation correction only. It does not change any production cost ceiling or current query policy entry. Exact-head CI must pass before treating it as verified.
