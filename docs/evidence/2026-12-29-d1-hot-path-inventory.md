# D1 hot-path inventory: source bounds, indexes and evidence status

**Recorded:** 2026-12-29T23:04:00Z UTC  
**Scope:** Read-only source/test/migration audit of the Worker-bound D1 repositories and research repository. No Cloudflare account call, D1/KV query, production log, migration or deployment.

## Runtime and research read-path inventory

| Path | Source bound / shape | Existing index or access path | Evidence and status |
|---|---|---|---|
| Heartbeat due-job selection | Requested limit up to 500; priority-aware conditional fresh/recovery lanes | `idx_rusty_runtime_jobs_priority_due`; parent/PK indexes for intent/submission/outcome identity checks | Confirmed starvation regression; 360 mixed-state rows plus 2,500 historical completed rows; both lane plans checked. Final conditional-lane VM comparison recorded separately. Correctness passed 2,609/2,609. |
| Open/recoverable job listing | Bounded result up to 2,000; multiple state/recovery branches | `idx_rusty_runtime_jobs_priority_due` and `idx_rusty_runtime_type_created_id`; partial-index branch split explored | Exact bound-parameter differential tests and write/storage trade-off evidence exist. No extra index/source change adopted because dense-case and index write/storage costs did not justify it. The held recovery scan is still dependent on the broad held population. |
| Recent public-comment history | Returns newest 10 verified public comments, but must inspect intents/outcomes until 10 qualifying rows are found | Broad record-type/created-time index; candidate partial comment-kind index | 50k-intent/50k-outcome synthetic review and 50-seed differential tests. Candidate intent-kind index reduced VM work but increased local insert cost materially; outcome-first index was workload-sensitive. No source/index change adopted. This remains an unbounded qualifying-history scan. |
| Discussion candidate selection | 72-hour freshness range; LIMIT 12 with community history or 1 without; full dynamic eligibility and community reordering | `idx_rusty_research_kind_created_id` narrows the creation-time range; score-order expression index not selected normally | High-volume test checks 3,000 stale-source + 1,000 fresh candidates, preserves source-time eligibility, and confirms indexed creation-time range/no full-table scan. Adversarial score-index experiments show LIMIT does not cap rows examined; no safe early cap/index adopted. The 72-hour eligible-range scan remains unbounded by row count. |
| Discussion discovery context | Four CTE windows each bounded to at most 2,000 | `idx_rusty_research_kind_created_id` | Repository test checks 2,000-row windows and EXPLAIN plans use the kind/created index without full-table scan. |
| Due joined conversations | Recent joined-conversation input capped at 2,000; output capped at 200 | `idx_rusty_research_kind_created_id` | Repository test checks the 2,000-row input bound and indexed plan. The due-time ranking sorts only that bounded input set. |
| Discussion candidate work-unit listing | Caller limit capped at 2,000 | `idx_rusty_research_kind_created_id` | Ordered kind/created index and explicit LIMIT. |
| General research record listing | Caller limit capped at 2,000; top-N cached; RSS self lane uses a dedicated forced partial index | `idx_rusty_research_kind_created_id`; `idx_rusty_research_rss_self_created` | 50k-record RSS fixture and query-plan/cache regression; candidate migration 0010 is not live-applied. |
| Learning history | Caller limit capped at 2,000 | `idx_rusty_learning_observed` | Schema index matches observed-time/ID ordering; no new index proposed. |
| Generic runtime histories (idea use, post drafts, heartbeat reports) | Callers pass explicit limits capped at 2,000 or lower | `idx_rusty_runtime_type_created_id` | Shared helper filters by record type and orders by created time/ID, matching the composite index. |
| Community action budget | Day/bucket/status aggregates and idempotent reservation checks | `idx_rusty_community_budget_day_bucket_status`; `idx_rusty_usage_day_status` / `idx_rusty_usage_day_bucket_status`; primary-key idempotency lookup | New 10,000-row SQLite fixture exercises the real snapshot and conditional reservation SQL. EXPLAIN QUERY PLAN verifies day/bucket and usage indexes, primary-key lookup, and no full reservation-table scan. No schema change. |

## Main conclusions

1. The primary due-job selector's correctness defect is fixed offline and has exact mixed-state, query-plan and VM-proxy evidence. Its priority-skew performance trade-off is documented; do not claim a universal savings.
2. Several research reads are explicitly bounded before expensive filtering or sorting (discovery windows, joined conversations, candidate work-unit lists, general history and learning history) and have matching ordered indexes.
3. Three scan gaps remain deliberately unmodified because safe result-preserving bounds or workload evidence are missing:
   - public-comment history must find the newest 10 *qualifying* visible comments, so LIMIT-before-outcome filtering is unsafe;
   - discussion-candidate selection has dynamic source-time, retry, prompt-version, terminal/defer and community-history rules, so an early candidate cap can omit the next eligible row;
   - open-job recovery selection has a broad held-state population and candidate indexes carry material write/storage trade-offs.
4. Offline SQLite plans/VM steps are diagnostic proxies only. They do not establish D1 rows_read, production CPU, or the cause of the 29 December daily-read exhaustion concern.
5. Account-wide measurement remains a separate Phase 2 requirement: the Worker meter covers only one bound database. Public documentation identifies a billing-matched account-wide D1 Insights endpoint, but its few-minute reporting delay leaves a tail that must be bounded or fail closed.

## Task 4 closure and residual scan risks

- The offline query-cost review now includes the community-action-budget aggregate and conditional reservation paths. A 10,000-row fixture checks the real snapshot/reservation SQL, day/bucket and usage indexes, idempotency lookup, and absence of a full reservation-table scan.
- Exact source/test head dca3ab9dfd8d7e5a7d3cdb47acdeb4147220c99d passed all five workflows: Source CI, fast feedback, offline verification, first-pass writing and offline CPU profile. The full suite, exact-SHA acceptance proof, reproducible build/archive and isolated build dry-runs passed. Later changes to the PR head are documentation-only.
- Three scan gaps remain intentionally unresolved because no safe result-preserving bound/index is justified: (1) recent public-comment history must find the newest 10 qualifying visible comments; (2) discussion-candidate selection examines its indexed 72-hour creation-time range under dynamic eligibility and community ordering; (3) open-job recovery scans the broad held-state population and candidate indexes have material write/storage trade-offs.
- The 27 December incident records available in the repository do not contain authoritative query-level D1 row counts for these paths. The 29 December incident record explicitly avoids live telemetry because no fresh production access was authorised. Therefore no production query can be attributed as the cause of the daily-read concern.
- Task 4's offline source/query-plan evidence is complete for the reviewed hot paths. The three residual scans remain visible engineering risks, not solved bounds. Do not add early limits or indexes without exact differential correctness and write-cost evidence.

No source or migration change is proposed by this inventory.
