# D1 per-query pre-execution cost contract

**Reviewed:** 2026-12-31T02:01:31.304Z UTC  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Policy source:** `src/persistence/d1-query-cost-policy.js`

## Coverage

The production D1 catalogues cover **128 exact query IDs plus 12 generated reservation-insert variants** (140 actual catalogue entries across heartbeat, research, community-budget, daily-governor and operation-mode preflight).

There are no generic read/write fallbacks. Unknown IDs fail catalogue construction. The 12 generated reservation-insert variants (three chain depths × two legacy-community settings × two shared-comment-guard settings) use a dedicated bounded policy.

## Enforcement

- Production heartbeat, research, community-budget, daily-governor and operation-mode preflight catalogues set `requireCostBounds: true`.
- `prepareAdmitted` and exact-SQL `prepare(...).bind(...)` reserve the query's worst-case read/write cost **before** provider prepare.
- Batches validate all members and reserve the combined cost before preparing the first provider statement.
- `all` and `run` responses are checked against per-query maxima. Missing or exceeded provider metadata fails closed.
- `first` cannot supply row counters; it is marked unknown rather than inferred as zero. The governor refuses to treat that snapshot as complete.
- Preflight budget: 200 rows read / 5 written.
- Whole non-Workflow heartbeat budget: 200,000 rows read / 18,439 written.
- Workflow step budgets: initialization 150,000 / 7,000; work unit 15,000 / 800; finalization 9,900 / 10,623; settlement 100 / 5. Initialization also preserves the full work-unit, finalization and settlement tail.
- The Workflow step class ceiling is applied after its bounded governor snapshot read and before the work callback. The complete maximum-cost sequence, including the 200-row / 11-write preflight allowance, is 175,200 reads and 18,439 writes, within the 200,000 / 18,439 heartbeat cap.
- Only one natural-heartbeat reservation may be in flight. The governor reserves up to the per-heartbeat ceiling and remaining daily working allowance, then replaces that reservation with measured usage at settlement before admitting the next slot. The 3.75m-read / 75k-write daily working ceilings and 25% provider reserve remain the hard limits.
- Write bounds include D1 index-maintenance and trigger writes, not just the number of logical table rows. The local Worker restart test measured 8 writes for a single generic runtime-record insert and 2 for a research-schedule upsert; the policy now admits 11 and 2 respectively. Bulk and bounded multi-row operations are multiplied by their maximum affected rows and index-write factor.
- Examples: community reconciliation is capped at 2,000 rows × 3 writes (6,000); discussion-source cleanup is capped at 2,000 rows × 5 writes (10,000); bulk heartbeat events are capped at 100 × 6 writes (600). These are pre-execution reservations and are checked against actual D1 metadata after execution.


The bounds are worst-case admission reservations, not observed averages. They are based on validated input maxima, bounded source windows, daily ledger ceilings, primary/unique-key lookups, supporting indexes and bounded join fan-out. SQL LIMITs are used where the caller supplies a bounded ID list or a bounded result window. The provider's actual row counters are checked after execution as a second line of defence; a declaration is not a substitute for its SQL/index proof.

## Per-query declarations

| Query ID | Maximum rows read | Maximum rows written | Bound basis |
|---|---:|---:|---|
| `community-budget-snapshot-read` | 55 | 0 | indexed-4-follow-and-51-comment-window-overflow-sentinels |
| `community-mark-uncertain` | 1 | 1 | single-reservation-key |
| `community-reconciliation-read` | 2000 | 0 | validated-2000-idempotency-key-array |
| `community-reconciliation-update` | 2000 | 2000 | validated-2000-key-arrays |
| `community-release` | 1 | 1 | single-reservation-key |
| `community-reservation-by-key-read` | 1 | 0 | unique-idempotency-key |
| `community-reservation-insert` | 5000 | 1 | bounded-daily-usage-and-community-ledgers |
| `community-reservation-window-read` | 51 | 0 | indexed-50-action-window-overflow-sentinel |
| `community-settle` | 1 | 1 | single-reservation-key |
| `community-shared-usage-aggregate-read` | 4000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `daily-governor-insert-state` | 1 | 1 | single-governor-day-key |
| `daily-governor-read-latest-snapshot` | 1 | 0 | single-latest-account-snapshot-key |
| `daily-governor-read-records` | 3 | 0 | three-primary-governor-record-keys |
| `daily-governor-update-state-cas` | 1 | 1 | single-governor-day-key |
| `daily-usage-reservation-window-read` | 1001 | 0 | indexed-daily-ledger-overflow-sentinel |
| `heartbeat-acknowledge-notification-write` | 1 | 1 | single-notification-key |
| `heartbeat-action-submission-state-update-write` | 1 | 1 | single-submission-record-key |
| `heartbeat-ai-invocation-increment` | 1 | 1 | daily-counter-primary-key |
| `heartbeat-ai-invocation-initialise` | 1001 | 1 | daily-ledger-window-and-single-row-insert |
| `heartbeat-ai-usage-report-read` | 4000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshot-no-legacy-read` | 3000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshot-read` | 4000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshots-no-legacy-read` | 3000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-budget-snapshots-read` | 4000 | 0 | daily-1000-reservation-and-chain-depth-cap |
| `heartbeat-daily-usage-reservation-window-read` | 1001 | 0 | indexed-daily-ledger-overflow-sentinel |
| `heartbeat-due-jobs-fresh-read` | 30006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-due-jobs-higher-priority-recovery-read` | 30006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-due-jobs-recovery-read` | 30006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-event-insert-returning` | 1 | 1 | single-event-key |
| `heartbeat-events-bulk-insert` | 100 | 100 | validated-bulk-values-array |
| `heartbeat-events-by-ids-read` | 2000 | 0 | validated-2000-id-array |
| `heartbeat-events-by-parent-read` | 2000 | 0 | indexed-parent-event-window |
| `heartbeat-held-jobs-read` | 2000 | 0 | indexed-2000-row-window |
| `heartbeat-job-candidate-window-read` | 5001 | 0 | indexed-job-window-overflow-sentinel |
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
| `heartbeat-open-jobs-read` | 30006 | 0 | 5001-job-window-plus-bounded-intent-and-outcome-existence-lookups |
| `heartbeat-operation-mode-versioned-update-write` | 1 | 1 | operation-mode-singleton-key |
| `heartbeat-outstanding-jobs-read` | 2000 | 0 | indexed-2000-row-window |
| `heartbeat-pending-notification-comment-page-states-read` | 500 | 0 | partial-index-pending-page-window |
| `heartbeat-pending-notifications-read` | 500 | 0 | indexed-pending-notification-window |
| `heartbeat-pending-notifications-with-jobs-read` | 1000 | 0 | bounded-notification-window-and-primary-job-lookups |
| `heartbeat-pending-public-action-submissions-read` | 8000 | 0 | 2000-submissions-plus-intent-job-and-outcome-lookups |
| `heartbeat-pending-usage-reservation-for-action-read` | 1 | 0 | indexed-pending-action-reservation-key |
| `heartbeat-pending-usage-reservation-for-job-read` | 2000 | 0 | indexed-2000-open-reservation-window-before-job-filter |
| `heartbeat-post-slots-by-day-read` | 2000 | 0 | indexed-day-window |
| `heartbeat-public-action-history-read` | 4000 | 0 | bounded-2000-intent-window-and-outcome-lookups |
| `heartbeat-public-action-intent-history-read` | 1001 | 0 | indexed-history-window-overflow-sentinel |
| `heartbeat-public-action-states-for-jobs-read` | 360 | 0 | 90-job-ids-with-latest-intent-intent-row-and-outcome-lookups |
| `heartbeat-public-action-submission-start-write` | 4 | 1 | submission-row-owner-outcome-and-reservation-lookups |
| `heartbeat-recent-public-comments-read` | 4000 | 0 | bounded-2000-comment-window-and-parent-lookups |
| `heartbeat-recoverable-held-jobs-read` | 8000 | 0 | 2000-held-jobs-plus-intent-submission-and-outcome-lookups |
| `heartbeat-report-upsert-returning` | 1 | 1 | single-report-key |
| `heartbeat-research-record-save` | 1 | 3 | single-research-record-plus-two-generation-trigger-writes |
| `heartbeat-retire-notification-write` | 1 | 1 | single-notification-key |
| `heartbeat-runtime-record-by-type-id-read` | 1 | 0 | primary-record-key |
| `heartbeat-runtime-record-by-type-idempotency-read` | 1 | 0 | indexed-idempotency-key |
| `heartbeat-runtime-record-by-type-secondary-key-read` | 1 | 0 | indexed-secondary-key |
| `heartbeat-runtime-record-by-type-tertiary-key-read` | 1 | 0 | indexed-tertiary-key |
| `heartbeat-runtime-record-insert` | 1 | 1 | single-runtime-record-key |
| `heartbeat-runtime-record-replace` | 1 | 1 | single-runtime-record-key |
| `heartbeat-runtime-records-by-type-list` | 2000 | 0 | indexed-2000-row-window |
| `heartbeat-shared-comment-reply-budget-snapshot-read` | 6000 | 0 | daily-reservation-and-community-ledger-caps |
| `heartbeat-stale-action-intent-owners-read` | 30000 | 0 | bounded-10000-owner-sources-and-2001-action-sentinel |
| `heartbeat-stale-community-reservation-candidates-read` | 4002 | 0 | 2001-community-window-plus-owner-job-lookups |
| `heartbeat-stale-running-jobs-read` | 2001 | 0 | indexed-stale-job-window-overflow-sentinel |
| `heartbeat-stale-usage-reservation-candidates-read` | 4002 | 0 | 2001-reservation-window-plus-owner-job-lookups |
| `heartbeat-submitted-post-attempt-count-read` | 1000 | 0 | daily-post-attempt-ledger-cap |
| `heartbeat-usage-reservation-by-id-read` | 1 | 0 | primary-reservation-key |
| `heartbeat-usage-reservation-for-action-read` | 1 | 0 | indexed-action-reservation-key |
| `heartbeat-usage-reservation-increment` | 1 | 1 | daily-counter-primary-key |
| `heartbeat-usage-reservation-initialise` | 1001 | 1 | daily-ledger-window-and-single-row-insert |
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
| `research-candidate-scan-page-read` | 2050 | 0 | bounded-2000-page-and-50-exclusion-keys |
| `research-deferred-retry-claim` | 1 | 2 | single-record-plus-generation-trigger |
| `research-discussion-candidate-work-units-read` | 2000 | 0 | indexed-2000-candidate-window |
| `research-discussion-checkpoint-window` | 2001 | 0 | primary-id-range-overflow-sentinel |
| `research-discussion-discovery-context-with-candidates-read` | 10000 | 0 | four-bounded-2000-history-windows-and-join-lookups |
| `research-discussion-discovery-context-without-candidates-read` | 6000 | 0 | three-bounded-2000-history-windows |
| `research-due-joined-conversations-read` | 2200 | 0 | bounded-2000-due-window-and-join-lookups |
| `research-finalization-plan-cleanup` | 1 | 1 | single-plan-key |
| `research-finalization-record-upsert` | 1 | 1 | single-finalization-record-key |
| `research-finalization-schedule-upsert` | 1 | 1 | single-schedule-key |
| `research-finalization-source-cleanup` | 2000 | 2000 | prechecked-2000-id-prefix-window |
| `research-learning-record-save` | 1 | 1 | single-learning-record-key |
| `research-learning-records-read` | 2000 | 0 | indexed-learning-history-window |
| `research-next-discussion-candidate-work-unit-read` | 2050 | 0 | bounded-2000-candidate-window-and-50-exclusion-keys |
| `research-next-joined-conversation-work-unit-read` | 2000 | 0 | indexed-2000-recent-joined-conversation-window |
| `research-record-by-id-read` | 1 | 0 | primary-research-record-key |
| `research-record-create-if-absent` | 1 | 2 | single-record-plus-generation-trigger |
| `research-record-upsert` | 1 | 3 | single-record-plus-old-and-new-generation-trigger |
| `research-records-by-kind-lane-read` | 4001 | 0 | bounded-2001-candidate-window-and-result-window |
| `research-records-by-kind-read` | 2000 | 0 | indexed-kind-history-window |
| `research-records-by-lane-read` | 2000 | 0 | composite-lane-created-id-index |
| `research-records-read` | 2000 | 0 | indexed-research-history-window |
| `research-scan-anchor-read` | 1 | 0 | indexed-keyset-anchor |
| `research-scan-best-candidates-read` | 104 | 0 | 51-candidate-keys-plus-cursor-generation-and-record-lookups |
| `research-scan-cursor-checkpoint` | 1 | 1 | single-cursor-key |
| `research-scan-cursor-claim` | 1 | 1 | single-cursor-key |
| `research-scan-cursor-complete` | 2 | 1 | cursor-and-generation-key-lookups |
| `research-scan-cursor-create` | 1 | 1 | single-cursor-key |
| `research-scan-cursor-read` | 1 | 0 | primary-cursor-key |
| `research-scan-generations-read` | 4 | 0 | four-fixed-generation-keys |
| `research-scan-page-read` | 2000 | 0 | indexed-keyset-page |
| `research-schedule-by-name-read` | 1 | 0 | primary-schedule-key |
| `research-schedule-by-name-update` | 1 | 1 | single-schedule-key |
| `research-task-claim` | 1 | 2 | single-record-plus-generation-trigger |
| `research-task-update-claimed` | 1 | 2 | single-record-plus-generation-trigger |
| `research-vote-decision-claim` | 1 | 1 | single-vote-decision-key |
| `heartbeat-usage-reservation-insert-* (12 variants)` | 5000 | 1 | bounded-daily-ledger-and-json-chain |

## Remaining verification and release gates

- Exact-head CI must pass on the current source commit. Offline CPU profiles are diagnostic only.
- The bounds still require final SQL-plan/index evidence review, particularly for multi-join recovery and aggregate queries. Any query whose real plan can exceed its declared bound must be corrected or denied before prepare.
- Account-wide Insights coverage is checked using Cloudflare's D1 Insights databases endpoint, exact UTC query window, returned count and 1,000-database truncation guard. Cloudflare says usage appears a few minutes after a batch but does not publish a maximum delay or completeness watermark; snapshots therefore remain explicitly `estimated`. Provider reference: https://developers.cloudflare.com/api/d1/insights/methods/databases/
- Migration 0012 is merged to `main` through PR #1634 but is not applied to production. Its schema/index prerequisites must be applied and verified before paging-dependent Worker deployment, with fresh explicit approval and current account-wide headroom evidence.

## Safety

No live Cloudflare/D1 query, production migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
